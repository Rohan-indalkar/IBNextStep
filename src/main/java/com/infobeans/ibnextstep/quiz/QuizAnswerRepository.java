package com.infobeans.ibnextstep.quiz;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuizAnswerRepository extends JpaRepository<QuizAnswer, String> {
    List<QuizAnswer> findByAttemptId(String attemptId);
    List<QuizAnswer> findByQuizId(String quizId);
}
