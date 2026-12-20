package com.infobeans.ibnextstep.quiz;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, String> {
    interface Progress {
        String getQuizId();
        AttemptStatus getStatus();
    }
    List<Progress> findByStudentId(String studentId);

    Optional<QuizAttempt> findByQuizIdAndStudentId(String quizId, String studentId);
    List<QuizAttempt> findByQuizId(String quizId);
    List<QuizAttempt> findByStatus(AttemptStatus status);
}
