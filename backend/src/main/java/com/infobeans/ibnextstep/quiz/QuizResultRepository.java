package com.infobeans.ibnextstep.quiz;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuizResultRepository extends JpaRepository<QuizResult, String> {
    Optional<QuizResult> findByQuizIdAndStudentId(String quizId, String studentId);
    List<QuizResult> findByQuizId(String quizId);
    List<QuizResult> findByStudentId(String studentId);
}
