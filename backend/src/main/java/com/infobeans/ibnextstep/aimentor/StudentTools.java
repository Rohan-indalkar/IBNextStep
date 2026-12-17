package com.infobeans.ibnextstep.aimentor;

import com.infobeans.ibnextstep.assignment.StudentAssignmentService;
import com.infobeans.ibnextstep.placement.PlacementService;
import com.infobeans.ibnextstep.resume.ResumeRepository;
import com.infobeans.ibnextstep.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import java.util.*;

@Service
@RequiredArgsConstructor
class StudentTools {
    private final JdbcTemplate db;
    private final PlacementService placements;
    private final StudentAssignmentService assignments;
    private final ResumeRepository resumes;

    static final Map<String,String> TOOLS = Map.of(
        "attendance", "My all-time attendance by status and percentage",
        "assignments", "My available assignments, deadlines and submission statuses",
        "quizzes", "My recent quiz results",
        "readiness", "My most recent trainer evaluations and placement readiness",
        "resume", "My latest resume review, suggestions and score",
        "placements", "My current placement opportunities and eligibility");

    boolean paused(String id) {
        return Boolean.TRUE.equals(db.queryForObject("""
            select exists(select 1 from quiz_attempt where student_id=? and status='IN_PROGRESS')
            or exists(select 1 from assessmentsession where student_id=? and status='IN_PROGRESS')
            """, Boolean.class, id, id));
    }

    Object read(String tool, User student) {
        String id = student.getId();
        return switch (tool) {
            case "attendance" -> db.queryForMap("""
                select count(*) total, sum(status='PRESENT') presentCount, sum(status='LATE') lateCount,
                sum(status='ABSENT') absentCount, round(avg(status='PRESENT')*100,2) percentage
                from attendance_records where student_id=?
                """, id);
            case "quizzes" -> db.queryForList("""
                select submitted_at,percentage,obtained_marks,total_marks,pending_manual_grading
                from quiz_result where student_id=? order by submitted_at desc limit 10
                """, id);
            case "readiness" -> db.queryForList("""
                select trainer_type,evaluated_at,overall_rubric_score,avg_quiz_percentage,
                avg_coding_percentage,attendance_percentage,final_eligible
                from student_evaluations where student_id=? order by evaluated_at desc limit 6
                """, id);
            case "assignments" -> assignments.listAvailable(student.getEmail()).stream()
                .limit(30).map(a -> Map.of("title", String.valueOf(a.getTitle()),
                    "due", String.valueOf(a.getDueDate()), "status",
                    Objects.toString(a.getSubmissionStatus(), "Not submitted"))).toList();
            case "placements" -> placements.browseForStudent(id, PageRequest.of(0, 20))
                .getContent().stream().map(p -> Map.of("company", String.valueOf(p.getCompanyName()),
                    "role", String.valueOf(p.getTitle()), "eligible", p.isEligible(),
                    "applied", p.isAlreadyApplied(), "canApply", p.isApplyEnabled())).toList();
            case "resume" -> resumes.findByStudentId(id).map(r -> r.getVersions())
                .filter(v -> !v.isEmpty()).map(v -> v.get(v.size()-1))
                .map(v -> Map.of("status", String.valueOf(v.getStatus()),
                    "score", Objects.toString(v.getScore(), "Unscored"),
                    "suggestions", Objects.toString(v.getSuggestions(), ""))).orElse(Map.of());
            default -> throw new IllegalArgumentException("Unknown tool");
        };
    }
}
