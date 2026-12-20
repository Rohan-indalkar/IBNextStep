package com.infobeans.ibnextstep.readiness;

import com.infobeans.ibnextstep.batch.*;
import com.infobeans.ibnextstep.common.ApiResponse;
import com.infobeans.ibnextstep.common.exception.*;
import com.infobeans.ibnextstep.placement.*;
import com.infobeans.ibnextstep.user.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.*;
import java.util.*;

@RestController
@RequestMapping("/api/readiness")
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReadinessController {
    private final JdbcTemplate db;
    private final com.infobeans.ibnextstep.notification.NotificationService notifications;
    private final UserRepository users;
    private final BatchRepository batches;
    private final PlacementApplicationRepository applications;

    private User actor(Authentication auth) {
        return users.findByEmail(auth.getName()).orElseThrow(() -> new AccessDeniedException("Unknown user"));
    }

    private User student(String id) {
        return users.findById(id).filter(u -> u.getRole() == Role.STUDENT)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
    }

    private Batch membership(String id, String studentId) {
        Batch batch = batches.findById(id).orElseThrow(() -> new ResourceNotFoundException("Batch not found"));
        if (!batch.getStudentIds().contains(studentId)) throw new BadRequestException("Student is outside this batch");
        return batch;
    }

    public record Outcome(@NotNull @PastOrPresent Instant offeredAt, @PastOrPresent Instant joinedAt) {}

    @PutMapping("/applications/{id}/outcome")
    @PreAuthorize("hasAnyRole('ADMIN','HR')")
    @Transactional
    public ApiResponse<Outcome> outcome(@PathVariable String id, @Valid @RequestBody Outcome body, Authentication auth) {
        PlacementApplication a = applications.lockForOutcome(id)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        if (a.getStatus() != PlacementApplicationStatus.SELECTED)
            throw new BadRequestException("Select the applicant first");
        if (a.getSelectedAt() != null && body.offeredAt().isBefore(a.getSelectedAt()))
            throw new BadRequestException("Offer cannot precede selection");
        if (body.joinedAt() != null && body.joinedAt().isBefore(body.offeredAt()))
            throw new BadRequestException("Joining cannot precede the offer");
        if (a.getJoinedAt() != null && body.joinedAt() == null)
            throw new BadRequestException("Cannot clear confirmed joining");
        if ("DECLINED".equals(a.getOfferResponse()))
            throw new BadRequestException("The applicant declined this offer");
        if (a.getRespondedAt()!=null && body.offeredAt().isAfter(a.getRespondedAt()))
            throw new BadRequestException("An offer must precede its response");
        if (body.joinedAt()!=null && a.getRespondedAt()!=null && body.joinedAt().isBefore(a.getRespondedAt()))
            throw new BadRequestException("Joining cannot precede acceptance");
        boolean joining = a.getJoinedAt()==null && body.joinedAt()!=null;
        boolean offered = a.getOfferedAt()==null;
        if (!offered && !a.getOfferedAt().truncatedTo(java.time.temporal.ChronoUnit.MILLIS)
                .equals(body.offeredAt().truncatedTo(java.time.temporal.ChronoUnit.MILLIS)))
            throw new BadRequestException("Use the original offer date");
        if (offered) a.setOfferedAt(body.offeredAt());
        a.setJoinedAt(body.joinedAt());
        User who=actor(auth);
        a.setOutcomeRecordedBy(who.getId());
        if ((joining || offered) && a.getStudentId()!=null)
            notifications.sendToUser(a.getStudentId(),joining ? "Joining confirmed" : "Offer recorded",
                    a.getPlacementTitle()+" at "+a.getCompanyName(),who.getRole().name(),"applications?item="+id);
        return ApiResponse.success(body);
    }

    @GetMapping("/placements")
    @PreAuthorize("hasAnyRole('ADMIN','HR')")
    public ApiResponse<?> placements() {
        return ApiResponse.success(db.queryForMap("""
            select count(offered_at) offers, count(joined_at) confirmedJoins,
                   count(distinct case when offered_at is not null then student_id end) studentsOffered,
                   count(distinct case when joined_at is not null then student_id end) studentsJoined,
                   round(100*count(joined_at)/nullif(count(offered_at),0),2) offerToJoinPercent
            from placement_applications
            """));
    }

    public record Review(@NotBlank String studentId, @NotBlank String batchId,
                         @Min(1) @Max(5) int fluency, @Min(1) @Max(5) int grammar,
                         @Min(1) @Max(5) int listening, @Min(1) @Max(5) int pronunciation,
                         @NotBlank @Size(max=1000) String feedback) {}

    @PostMapping("/english")
    @PreAuthorize("hasAnyRole('ADMIN','TRAINER')")
    @Transactional
    public ApiResponse<?> review(@Valid @RequestBody Review body, Authentication auth) {
        User reviewer = actor(auth);
        student(body.studentId());
        Batch b = membership(body.batchId(), body.studentId());
        if (reviewer.getRole() != Role.ADMIN && !reviewer.getId().equals(b.getSoftSkillTrainerId())
                && !reviewer.getId().equals(b.getTechnicalTrainerId()))
            throw new AccessDeniedException("Not assigned to this batch");
        db.update("""
            insert into communication_reviews
            (student_id,batch_id,trainer_id,fluency,grammar,listening,pronunciation,feedback)
            values (?,?,?,?,?,?,?,?)
            """, body.studentId(),body.batchId(),reviewer.getId(),body.fluency(),body.grammar(),
                body.listening(),body.pronunciation(),body.feedback());
        notifications.sendToUser(body.studentId(),"Communication feedback available",b.getName(),
                reviewer.getRole().name(),"evaluations");
        return ApiResponse.success("Review recorded");
    }

    private void checkReader(String studentId, Authentication auth) {
        User reader = actor(auth);
        if (reader.getRole() != Role.ADMIN && !reader.getId().equals(studentId))
            throw new AccessDeniedException("Private student record");
        student(studentId);
    }

    @GetMapping("/students/{id}/english")
    @PreAuthorize("hasAnyRole('ADMIN','STUDENT','TRAINER')")
    public ApiResponse<?> english(@PathVariable String id, @RequestParam String batchId, Authentication auth) {
        User reader = actor(auth);
        if (reader.getRole() == Role.TRAINER) {
            Batch b = membership(batchId,id);
            if (!reader.getId().equals(b.getTechnicalTrainerId()) && !reader.getId().equals(b.getSoftSkillTrainerId()))
                throw new AccessDeniedException("Not assigned to this batch");
        } else checkReader(id,auth);
        return ApiResponse.success(db.queryForList("""
            select reviewed_at, fluency, grammar, listening, pronunciation, feedback,
                   (fluency+grammar+listening+pronunciation)*5 as scorePercent
            from communication_reviews where student_id=? and batch_id=? order by reviewed_at, id
            """,id,batchId));
    }

    public record Admission(@NotNull @PastOrPresent Instant admittedAt) {}

    @PutMapping("/students/{id}/admission")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ApiResponse<?> admission(@PathVariable String id, @Valid @RequestBody Admission body) {
        student(id);
        db.update("update users set admitted_at=? where id=?", java.sql.Timestamp.from(body.admittedAt()),id);
        return ApiResponse.success(body);
    }

    @GetMapping("/students/{id}/timeline")
    @PreAuthorize("hasAnyRole('ADMIN','STUDENT')")
    public ApiResponse<?> timeline(@PathVariable String id, Authentication auth) {
        checkReader(id,auth);
        return ApiResponse.success(db.queryForList("""
            with apps as (select * from placement_applications where student_id=?)
            select * from (
              select created_at as eventTime, 'ACCOUNT_CREATED' as eventType, id as referenceId from users where id=?
              union all select admitted_at,'ADMITTED',id from users where id=?
              union all select evaluated_at,'EVALUATION',id from student_evaluations where student_id=?
              union all select reviewed_at,'ENGLISH_REVIEW',batch_id from communication_reviews where student_id=?
              union all select issued_at,'CERTIFICATE',code from certificates where student_id=?
              union all select revoked_at,'REVOKED',code from certificates where student_id=?
              union all select applied_at,'APPLIED',id from apps
              union all select shortlisted_at,'SHORTLISTED',id from apps
              union all select rejected_at,'REJECTED',id from apps
              union all select selected_at,'SELECTED',id from apps
              union all select offered_at,'OFFERED',id from apps
              union all select joined_at,'JOINED',id from apps
            ) events where eventTime is not null order by eventTime, eventType
            """,id,id,id,id,id,id,id));
    }

    @GetMapping("/batches")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<?> compare() {
        return ApiResponse.success(db.queryForList("""
            with latest as (
                select e.*, row_number() over (partition by batch_id,student_id,trainer_type
                    order by evaluated_at desc,id desc) as rn from student_evaluations e
            ), scores as (
                select batch_id,student_id,avg(overall_rubric_score) rubric,
                    avg(avg_quiz_percentage) quiz,avg(avg_coding_percentage) coding
                from latest where rn=1 group by batch_id,student_id
            ), reviews as (
                select batch_id,student_id,(fluency+grammar+listening+pronunciation)*5 englishScore,
                    row_number() over (partition by batch_id,student_id order by reviewed_at desc,id desc) as rn
                from communication_reviews
            ), members as (
                select batch_id,student_id from scores
                union
                select batch_id,student_id from reviews where rn=1
            )
            select b.id,b.name,coalesce(json_length(b.student_ids),0) enrolled,count(s.student_id) evaluated,
                round(avg(s.rubric),2) rubric,round(avg(s.quiz),2) quizPercent,
                round(avg(s.coding),2) codingPercent,count(r.student_id) englishReviewed,
                round(avg(r.englishScore),2) englishPercent
            from batches b left join members m on m.batch_id=b.id
                and json_contains(b.student_ids,json_quote(m.student_id))
            left join scores s on s.batch_id=b.id and s.student_id=m.student_id
            left join reviews r on r.batch_id=b.id and r.student_id=m.student_id and r.rn=1
            group by b.id,b.name,json_length(b.student_ids) order by b.name,b.id
            """));
    }

    public record Completion(@NotBlank String studentId, @NotBlank String batchId,
                             @AssertTrue boolean completionConfirmed) {}

    @PostMapping("/certificates")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ApiResponse<?> issue(@Valid @RequestBody Completion body, Authentication auth) {
        User u = student(body.studentId());
        Batch b = membership(body.batchId(),u.getId());
        String code = UUID.randomUUID().toString();
        db.update("""
            insert into certificates(code,student_id,batch_id,recipient,program,issued_by)
            values (?,?,?,?,?,?)
            """,code,u.getId(),b.getId(),(u.getFirstName()+" "+u.getLastName()).trim(),b.getName(),actor(auth).getId());
        notifications.sendToUser(u.getId(),"Certificate issued",b.getName(),"ADMIN","certificates?item="+code);
        return verify(code);
    }

    @PostMapping("/certificates/{code}/revoke")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ApiResponse<?> revoke(@PathVariable String code, Authentication auth) {
        int changed = db.update("update certificates set revoked_at=utc_timestamp(6),revoked_by=? where code=? and revoked_at is null",
                actor(auth).getId(),code);
        if (changed>0) notifications.sendToUser(db.queryForObject("select student_id from certificates where code=?",String.class,code),
                "Certificate revoked","Contact your administrator with any questions.","ADMIN","certificates?item="+code);
        return verify(code);
    }

    @GetMapping("/verify/{code}")
    public ApiResponse<?> verify(@PathVariable String code) {
        var rows = db.queryForList("""
            select code,recipient,program,issued_at,if(revoked_at is null,'VALID','REVOKED') as status
            from certificates where code=?
            """,code);
        if (rows.isEmpty()) throw new ResourceNotFoundException("Certificate not found");
        return ApiResponse.success(rows.get(0));
    }
}
