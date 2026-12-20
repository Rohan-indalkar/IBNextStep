package com.infobeans.ibnextstep.placement;

import com.infobeans.ibnextstep.placement.dto.EligibilityCheckResponse;
import com.infobeans.ibnextstep.resume.Resume;
import com.infobeans.ibnextstep.resume.ResumeRepository;
import com.infobeans.ibnextstep.resume.ResumeStatus;
import com.infobeans.ibnextstep.studentevaluation.StudentEvaluation;
import com.infobeans.ibnextstep.studentevaluation.StudentEvaluationRepository;
import com.infobeans.ibnextstep.studentevaluation.StudentMetricsService;
import com.infobeans.ibnextstep.studentevaluation.StudentRawMetrics;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Evaluates a student against a campus placement's {@link Placement.EligibilityCriteria}.
 * <p>
 * Reuses the exact same numbers as the rest of the platform rather than
 * recomputing anything: system metrics come from {@link StudentMetricsService}
 * (the same source {@code StudentEvaluationService} uses for trainer
 * evaluations), the "Student Evaluation" criterion reads the student's latest
 * {@link StudentEvaluation} record, and resume completion reads {@link Resume}.
 * <p>
 * Every configured rule is checked — a student's response always lists every
 * rule they fail, not just the first one, per the required student-facing flow.
 */
@Service
@RequiredArgsConstructor
public class PlacementEligibilityService {

    private final StudentMetricsService studentMetricsService;
    private final StudentEvaluationRepository studentEvaluationRepository;
    private final ResumeRepository resumeRepository;

    public EligibilityCheckResponse check(String studentId, Placement.EligibilityCriteria criteria) {
        List<EligibilityCheckResponse.FailedCriterion> failures = new ArrayList<>();

        // Off-campus (or a campus drive somehow created without criteria) has nothing to gate on.
        if (criteria == null) {
            return EligibilityCheckResponse.builder().eligible(true).build();
        }

        StudentRawMetrics metrics = studentMetricsService.computeRawMetrics(studentId);

        var rules = new ArrayList<EligibilityCheckResponse.Rule>();
        check(rules, "Attendance", criteria.getMinAttendancePercentage(), metrics.getAttendancePercentage(), "%");
        check(rules, "Quiz Score", criteria.getMinQuizPercentage(), metrics.getAvgQuizPercentage(), "%");
        check(rules, "Coding Assessment Score", criteria.getMinCodingPercentage(), metrics.getAvgCodingPercentage(), "%");
        check(rules, "Mock Interview Score", criteria.getMinMockInterviewRating(), metrics.getAvgMockInterviewRating(), "/10");
        if (criteria.getMinStudentEvaluationScore() != null) {
            Double score = studentEvaluationRepository.findTopByStudentIdOrderByEvaluatedAtDesc(studentId)
                    .map(StudentEvaluation::getOverallRubricScore).orElse(null);
            check(rules, "Student Evaluation",criteria.getMinStudentEvaluationScore(),score,"/10");
        }
        if (Boolean.TRUE.equals(criteria.getRequireResumeApproved())) {
            ResumeStatus status = resumeRepository.findByStudentId(studentId).map(Resume::getCurrentStatus).orElse(null);
            rules.add(new EligibilityCheckResponse.Rule("Resume","Approved",status==null ? "Not submitted" : status.name(),
                    status==ResumeStatus.APPROVED,null,""));
        }
        for (var rule : rules) {
            if (!rule.passed()) failures.add(criterion(rule.criterion(), rule.required(), rule.current(),
                    rule.criterion() + " requires " + rule.required() + ", current: " + rule.current()));
        }
        return EligibilityCheckResponse.builder().eligible(failures.isEmpty()).failedCriteria(failures).rules(rules).build();
    }

    private void check(List<EligibilityCheckResponse.Rule> rules,String label,Double required,Double current,String unit) {
        if (required==null) return;
        rules.add(new EligibilityCheckResponse.Rule(label,required+unit,current==null ? "No record" : current+unit,
                current!=null && current>=required,current==null ? null : Math.round(Math.max(0,required-current)*100)/100.0,unit));
    }

    private EligibilityCheckResponse.FailedCriterion criterion(String name, String required, String current, String reason) {
        return EligibilityCheckResponse.FailedCriterion.builder()
                .criterion(name)
                .required(required)
                .current(current)
                .reason(reason)
                .build();
    }
}
