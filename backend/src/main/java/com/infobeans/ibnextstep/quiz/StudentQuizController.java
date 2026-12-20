package com.infobeans.ibnextstep.quiz;

import com.infobeans.ibnextstep.common.ApiResponse;
import com.infobeans.ibnextstep.quiz.dto.AutoSaveRequest;
import com.infobeans.ibnextstep.quiz.dto.StudentQuestionView;
import com.infobeans.ibnextstep.quiz.dto.SubmitQuizRequest;
import com.infobeans.ibnextstep.quiz.dto.ViolationRequest;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/student/quizzes")
@RequiredArgsConstructor
@PreAuthorize("hasRole('STUDENT')")
public class StudentQuizController {

    private final StudentQuizService studentQuizService;

    public record Instructions(String id, String title, String topic, Difficulty difficulty,
                               int questionCount, int durationMinutes, double passingPercentage,
                               String batchId, String language, List<QuestionType> questionTypes,
                               QuizStatus status, java.time.Instant publishedAt, AttemptStatus attemptStatus) {
        static Instructions from(Quiz quiz, AttemptStatus attemptStatus) {
            return new Instructions(quiz.getId(),quiz.getTitle(),quiz.getTopic(),quiz.getDifficulty(),
                    quiz.getQuestionCount(),quiz.getDurationMinutes(),quiz.getPassingPercentage(),
                    quiz.getBatchId(),quiz.getLanguage(),quiz.getQuestionTypes(),quiz.getStatus(),quiz.getPublishedAt(),attemptStatus);
        }
    }

    @GetMapping
    public ApiResponse<List<Instructions>> listAssigned(Authentication auth) {
        var states = studentQuizService.progress(auth.getName());
        return ApiResponse.success(studentQuizService.listAssigned(auth.getName()).stream()
                .map(q -> Instructions.from(q,states.get(q.getId()))).toList());
    }

    @GetMapping("/{id}")
    public ApiResponse<Instructions> getInstructions(@PathVariable String id, Authentication auth) {
        return ApiResponse.success(Instructions.from(studentQuizService.getInstructions(auth.getName(), id),studentQuizService.progress(auth.getName()).get(id)));
    }

    @PostMapping("/{id}/start")
    public ApiResponse<List<StudentQuestionView>> start(@PathVariable String id, Authentication auth, HttpServletRequest httpRequest) {
        String ip = extractIp(httpRequest);
        String userAgent = httpRequest.getHeader("User-Agent");
        return ApiResponse.success(studentQuizService.start(auth.getName(), id, ip, userAgent));
    }

    @PostMapping("/{id}/autosave")
    public ApiResponse<Void> autoSave(@PathVariable String id, @Valid @RequestBody AutoSaveRequest request, Authentication auth) {
        studentQuizService.autoSave(auth.getName(), id, request);
        return ApiResponse.success("Progress saved", null);
    }

    @PostMapping("/{id}/submit")
    public ApiResponse<QuizResult> submit(@PathVariable String id, @RequestBody(required = false) SubmitQuizRequest request, Authentication auth) {
        return ApiResponse.success("Quiz submitted", studentQuizService.submit(auth.getName(), id, request));
    }

    @PostMapping("/{id}/violation")
    public ApiResponse<Map<String, Object>> violation(@PathVariable String id, @Valid @RequestBody ViolationRequest request, Authentication auth) {
        return ApiResponse.success(studentQuizService.recordViolation(auth.getName(), id, request.getType()));
    }

    /** "IP Address Logging" — X-Forwarded-For first (behind a proxy/load balancer), falling back to the direct remote address. */
    private String extractIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
