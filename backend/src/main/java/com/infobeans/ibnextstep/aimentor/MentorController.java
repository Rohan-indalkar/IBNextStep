package com.infobeans.ibnextstep.aimentor;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.infobeans.ibnextstep.user.*;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.*;
import java.util.concurrent.*;

@Slf4j
@RestController
@RequestMapping("/api/student/ai-mentor")
@PreAuthorize("hasRole('STUDENT')")
@RequiredArgsConstructor
public class MentorController {
    private final UserRepository users;
    private final JdbcTemplate db;
    private final TransactionTemplate tx;
    private final StudentTools tools;
    private final GeminiMentor gemini;
    private final ObjectMapper json;
    private final Set<String> running = ConcurrentHashMap.newKeySet();
    private final Semaphore slots = new Semaphore(6);
    private final Map<String, Integer> counts = new HashMap<>();
    private long minute;

    private synchronized boolean allowed(String id) {
        long now = System.currentTimeMillis()/60000;
        if (minute != now) { counts.clear(); minute = now; }
        return counts.merge(id, 1, Integer::sum) <= 8;
    }

    private User student(Authentication auth) {
        return users.findByEmail(auth.getName()).filter(u -> u.getRole() == Role.STUDENT)
            .orElseThrow(() -> new AccessDeniedException("Student required"));
    }

    record ThreadInfo(String id, String title, boolean records) {}
    record Turn(String question, String answer) {}
    public record Request(@Size(max=36) String id, @NotBlank @Size(max=4000) String question, boolean records) {}

    @GetMapping("/history")
    public Object history(Authentication auth) {
        String owner = student(auth).getId();
        if (tools.paused(owner)) return Map.of("paused", true);
        return Map.of("threads", db.query("""
            select id,title,use_records from ai_conversations where student_id=? order by updated_at desc
            """, (rs,n) -> new ThreadInfo(rs.getString(1),rs.getString(2),rs.getBoolean(3)), owner));
    }

    @GetMapping("/history/{id}")
    public Object messages(Authentication auth, @PathVariable String id) {
        String owner = student(auth).getId();
        if (tools.paused(owner)) return Map.of("paused", true);
        return Map.of("turns", turns(owner,id,100));
    }

    private List<Turn> turns(String owner, String id, int limit) {
        var rows = db.query("""
            select m.question,m.answer from ai_messages m join ai_conversations c on c.id=m.conversation_id
            where c.student_id=? and c.id=? order by m.id desc limit ?
            """,(rs,n) -> new Turn(rs.getString(1),rs.getString(2)),owner,id,limit);
        Collections.reverse(rows);
        return rows;
    }

    @DeleteMapping("/history/{id}")
    public void delete(Authentication auth, @PathVariable String id) {
        db.update("delete from ai_conversations where student_id=? and id=?",student(auth).getId(),id);
    }

    @PostMapping("/chat")
    public void chat(Authentication auth, @Valid @RequestBody Request req, HttpServletResponse response)
            throws IOException {
        var user = student(auth);
        String owner = user.getId();
        response.setContentType("application/x-ndjson;charset=UTF-8");
        response.setHeader("Cache-Control","no-store, no-transform");
        response.setHeader("X-Accel-Buffering","no");
        var out = response.getOutputStream();
        GeminiMentor.Sink sink = (type,value) -> {
            out.write(json.writeValueAsBytes(Map.of(type,value)));
            out.write(10);
            out.flush();
        };
        if (tools.paused(owner)) { sink.send("paused","Assessment in progress"); return; }
        if (!running.add(owner)) { sink.send("error","Please wait for your previous reply."); return; }
        try {
            if (!allowed(owner) || !slots.tryAcquire()) {
                sink.send("error","Too many requests. Please try again in a minute.");
                return;
            }
            try {
                String id = req.id() == null ? UUID.randomUUID().toString() : req.id();
                var context = new ArrayList<Object>();
                if (req.id() != null) {
                    if (db.queryForObject("""
                        select count(*) from ai_conversations where id=? and student_id=? and use_records=?
                        """,Integer.class,id,owner,req.records()) != 1) {
                        sink.send("error","Chat unavailable. Start a new chat.");
                        return;
                    }
                    for (Turn t : turns(owner,id,6)) {
                        context.add(GeminiMentor.content("user", t.question()));
                        context.add(GeminiMentor.content("model", t.answer()));
                    }
                }
                context.add(GeminiMentor.content("user",req.question()));
                sink.send("status","Thinking");
                String answer = gemini.answer(user, req.records(), context, sink);
                tx.executeWithoutResult(status -> {
                    if (req.id() == null) {
                        db.update("insert into ai_conversations(id,student_id,title,use_records) values(?,?,left(?,100),?)",
                            id,owner,req.question(),req.records());
                    } else if (db.update("update ai_conversations set updated_at=now(6) where id=? and student_id=?",
                            id,owner) != 1) throw new IllegalStateException();
                    db.update("insert into ai_messages(conversation_id,question,answer) values(?,?,?)",
                        id,req.question(),answer);
                });
                sink.send("done",id);
            } finally { slots.release(); }
        } catch (GeminiMentor.QuotaException e) {
            sink.send("error","AI usage limit reached. Please try later.");
        } catch (Exception e) {
            log.warn("Mentor request failed ({})",e.getClass().getSimpleName());
            sink.send("error","Reply interrupted. Please try again.");
        } finally { running.remove(owner); }
    }
}
