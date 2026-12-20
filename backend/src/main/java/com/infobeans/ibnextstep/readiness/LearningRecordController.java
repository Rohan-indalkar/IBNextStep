package com.infobeans.ibnextstep.readiness;

import com.infobeans.ibnextstep.batch.*;
import com.infobeans.ibnextstep.common.ApiResponse;
import com.infobeans.ibnextstep.common.exception.ResourceNotFoundException;
import com.infobeans.ibnextstep.course.*;
import com.infobeans.ibnextstep.mockinterview.*;
import com.infobeans.ibnextstep.user.*;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LearningRecordController {
    private final UserRepository users;
    private final BatchRepository batches;
    private final CourseRepository courses;
    private final MockInterviewRepository interviews;
    private final JdbcTemplate db;

    @GetMapping("/admin/eligibility-rules")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<?> rules(
            @org.springframework.beans.factory.annotation.Value("${placement.eligibility.min-attendance-percentage:75}") double attendance,
            @org.springframework.beans.factory.annotation.Value("${placement.eligibility.min-quiz-percentage:60}") double quizzes,
            @org.springframework.beans.factory.annotation.Value("${placement.eligibility.min-coding-percentage:50}") double coding,
            @org.springframework.beans.factory.annotation.Value("${placement.eligibility.min-mock-interview-rating:6}") double mock) {
        return ApiResponse.success(Map.of("attendance",attendance,"quizzes",quizzes,"coding",coding,"mock",mock));
    }

    @GetMapping("/admin/roster")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<?> roster(@RequestParam(required=false) String batch) {
        if (batch==null) return ApiResponse.success(db.queryForList("select id,name from batches order by name"));
        return ApiResponse.success(db.queryForList("""
            select u.id,concat_ws(' ',u.first_name,u.last_name) name,u.email,c.code,c.revoked_at revokedAt
            from users u join batches b on b.id=? and json_contains(b.student_ids,json_quote(u.id))
            left join certificates c on c.student_id=u.id and c.batch_id=b.id
            where u.role='STUDENT' order by u.first_name,u.last_name
            """,batch));
    }

    private User actor(Authentication auth) {
        return users.findByEmail(auth.getName()).orElseThrow(() -> new AccessDeniedException("Unknown account"));
    }

    @GetMapping("/student/courses")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<?> courses(Authentication auth) {
        List<Batch> mine = batches.findByStudentIdsContaining(actor(auth).getId());
        var names = courses.findAllById(mine.stream().map(Batch::getCourseId).filter(Objects::nonNull).distinct().toList())
                .stream().collect(Collectors.toMap(Course::getId,Course::getName));
        return ApiResponse.success(mine.stream().map(b -> Map.of(
                "batch",b.getName(),"batchId",b.getId(),"course",names.getOrDefault(b.getCourseId(),b.getName()),
                "status",String.valueOf(b.getStatus()),"timetable",b.getTimetable()==null ? List.of() :
                b.getTimetable().stream().filter(t->t.getDate()!=null).map(t->Map.of(
                        "date",t.getDate(),"topic",Objects.toString(t.getTopic(),"Class"))).toList())).toList());
    }

    @GetMapping("/student/learning-record")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<?> mine(Authentication auth) {
        return ApiResponse.success(recordFor(actor(auth).getId(),null));
    }

    @GetMapping("/trainer/batches/{batch}/students/{student}/learning-record")
    @PreAuthorize("hasRole('TRAINER')")
    public ApiResponse<?> review(@PathVariable String batch,@PathVariable String student,Authentication auth) {
        String trainer = actor(auth).getId();
        Batch b = batches.findById(batch).orElseThrow(() -> new ResourceNotFoundException("Batch not found"));
        if ((!trainer.equals(b.getTechnicalTrainerId()) && !trainer.equals(b.getSoftSkillTrainerId()))
                || !b.getStudentIds().contains(student)) throw new AccessDeniedException("Student outside your class");
        return ApiResponse.success(recordFor(student,batch));
    }

    // Each trainer query is restricted to the authorized batch. Never return drafts, code or answer keys.
    private List<Map<String,Object>> rows(String sql,String student,String batch) {
        return db.queryForList(sql,student,batch,batch);
    }

    private Map<String,Object> recordFor(String student,String batch) {
        var data = new LinkedHashMap<String,Object>();
        data.put("assignments",rows("""
            select a.id, a.title, s.status, s.submitted_at submittedAt, s.rating,s.feedback
            from assignment_submissions s join assignments a on s.assignment_id=a.id
            where s.student_id=? and (? is null or s.batch_id=?) order by s.submitted_at desc
            """,student,batch));
        data.put("coding",rows("""
            select a.id,a.title,s.status,s.attempt_number attemptNumber,s.submitted_at submittedAt,
                s.total_marks_awarded marks,a.passing_marks passingMarks,
                (select sum(q.marks) from codingquestion q where q.assessment_id=a.id) total
            from assessmentsession s join assessment a on s.assessment_id=a.id
            where s.student_id=? and (? is null or a.batch_id=?) and s.status <> 'IN_PROGRESS'
            order by s.submitted_at desc
            """,student,batch));
        data.put("feedback",rows("""
            select e.trainer_name trainerName,e.trainer_type trainerType,e.remarks,e.evaluated_at evaluatedAt,
                   e.overall_rubric_score score,e.final_eligible eligible,b.name batch
            from student_evaluations e join batches b on b.id=e.batch_id
            where e.student_id=? and (? is null or e.batch_id=?) order by e.evaluated_at desc
            """,student,batch));
        data.put("english",rows("""
            select reviewed_at reviewedAt, feedback,fluency,grammar,listening,pronunciation,
                   (fluency+grammar+listening+pronunciation)*5 score
            from communication_reviews where student_id=? and (? is null or batch_id=?) order by reviewed_at desc
            """,student,batch));
        var mocks = interviews.findByStudentIdOrderByScheduledAtDesc(student).stream()
                .filter(i -> batch==null || batch.equals(i.getBatchId())).map(i -> {
                    var row = new LinkedHashMap<String,Object>();
                    row.put("id",i.getId());
                    row.put("trainer",i.getTrainerName());
                    row.put("type",i.getInterviewType());
                    row.put("status",i.getStatus());
                    row.put("scheduledAt",i.getScheduledAt());
                    row.put("minutes",i.getDurationMinutes());
                    if (batch==null) {
                        row.put("notes",i.getNotes());
                        row.put("reason",i.getCancellationReason());
                        if (i.getStatus()==MockInterviewStatus.SCHEDULED) row.put("link",i.getMeetingLink());
                    }
                    if (i.getStatus()==MockInterviewStatus.PUBLISHED && i.getEvaluation()!=null) {
                        var e=i.getEvaluation();
                        row.put("score",e.getOverallRating());
                        row.put("scores",e.getScores());
                        row.put("strengths",e.getStrengths());
                        row.put("weaknesses",e.getWeaknesses());
                        row.put("suggestions",e.getImprovementSuggestions());
                        row.put("feedback",e.getAdditionalComments());
                    }
                    return row;
                }).toList();
        data.put("interviews",mocks);
        if(batch!=null) {
            data.put("attendance",db.queryForList("""
                select date,status from attendance_records where student_id=? and batch_id=? order by date desc
                """,student,batch));
            data.put("quizzes",db.queryForList("""
                select q.title,r.percentage,r.passed,r.submitted_at submittedAt
                from quiz_result r join quiz q on r.quiz_id=q.id where r.student_id=? and q.batch_id=?
                order by r.submitted_at desc
                """,student,batch));
            data.put("resume",db.queryForList("select current_status status from resumes where student_id=?",student));
        }
        return data;
    }

    @GetMapping("/student/certificates")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<?> certificates(Authentication auth) {
        return ApiResponse.success(db.queryForList("""
            select code,program,recipient,issued_at issuedAt,revoked_at revokedAt from certificates
            where student_id=? order by issued_at desc
            """,actor(auth).getId()));
    }

    @GetMapping("/admin/certificates")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<?> certificates(@RequestParam(defaultValue="0") int page) {
        return ApiResponse.success(db.queryForList("""
            select code,program,recipient,issued_at issuedAt,revoked_at revokedAt from certificates
            order by issued_at desc,code limit 31 offset ?
            """,Math.max(0L,page*30L)));
    }
}
