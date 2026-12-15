package com.infobeans.ibnextstep.readiness;

import com.infobeans.ibnextstep.common.ApiResponse;
import com.infobeans.ibnextstep.placement.PlacementService;
import com.infobeans.ibnextstep.placement.dto.EligibilityCheckResponse.FailedCriterion;
import com.infobeans.ibnextstep.quiz.ai.GeminiClient;
import com.infobeans.ibnextstep.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/readiness")
@RequiredArgsConstructor
public class CoachingController {
    private final UserRepository users;
    private final PlacementService placements;
    private final ReadinessController readiness;
    private final GeminiClient gemini;

    public record Advice(String source, String guidance) {}
    public record Plan(boolean eligible, boolean applyEnabled, List<FailedCriterion> gaps, Advice advice) {}

    @PostMapping("/placements/{id}/practice-plan")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<Plan> practice(@PathVariable String id, Authentication auth) {
        var student = users.findByEmail(auth.getName()).orElseThrow(() -> new AccessDeniedException("Unknown user"));
        var placement = placements.getForStudent(student.getId(), id);
        var gaps = placement.getEligibility().getFailedCriteria();
        // Only server-defined criteria names leave the application.
        var topics = gaps.stream().map(FailedCriterion::getCriterion).distinct().toList();
        String fallback = topics.isEmpty()
                ? "Practice a project explanation, complete a timed coding exercise and request a mock interview."
                : "Review the listed requirements with your trainer. Work through one gap at a time: "
                    + String.join(", ", topics) + ". Recheck your progress after the next evaluation.";
        var advice = suggest("Write a short three-day interview preparation plan with one concrete task per day. "
                + "Focus on these areas if present: " + topics + ". Do not decide eligibility or promise selection.",fallback);
        return ApiResponse.success(new Plan(placement.isEligible(),placement.isApplyEnabled(),gaps,advice));
    }

    @PostMapping("/placements/recruitment-insights")
    @PreAuthorize("hasAnyRole('HR','ADMIN')")
    public ApiResponse<Advice> insights() {
        var totals = (Map<?,?>) readiness.placements().getData();
        long offers = ((Number) totals.get("offers")).longValue();
        long joined = ((Number) totals.get("confirmedJoins")).longValue();
        if (offers == 0) return ApiResponse.success(new Advice("RULES","Record offers first to measure joining progress."));
        String fallback = offers == joined ? "All recorded offers have a confirmed start. Review new offers weekly."
                : (offers-joined) + " offers have no confirmed start. Check scheduled joining dates and follow up before treating them as declined.";
        return ApiResponse.success(suggest("Give HR two recruitment process improvements using only aggregate counts. "
                + "Offers: " + offers + ". Confirmed joins: " + joined
                + ". Unconfirmed does not imply declined. Avoid individual hiring recommendations.", fallback));
    }

    private Advice suggest(String prompt,String fallback) {
        if (gemini.configured()) {
            try {
                String text = gemini.generate(prompt);
                if (text != null && !text.isBlank()) return new Advice("GEMINI",text);
            } catch (RuntimeException unavailable) {
                // Advice is optional. Eligibility and recorded outcomes remain unchanged.
            }
        }
        return new Advice("RULES",fallback);
    }
}
