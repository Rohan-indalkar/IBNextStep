package com.infobeans.ibnextstep.quiz;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class QuizPublisher {
    private final QuizRepository quizzes;
    private final TrainerQuizService service;

    @Scheduled(fixedDelay = 30000)
    public void run() {
        for (Quiz quiz : quizzes.findByStatusAndScheduledAtLessThanEqual(QuizStatus.SCHEDULED,java.time.Instant.now())) {
            try { service.publishDue(quiz.getId()); }
            catch (RuntimeException ex) { log.warn("Scheduled quiz {} could not be published: {}",quiz.getId(),ex.getClass().getSimpleName()); }
        }
    }
}
