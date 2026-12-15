package com.infobeans.ibnextstep.quiz;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "quiz_result")
public class QuizResult {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String quizId;
    @Column(length = 64)
    private String studentId;
    @Column(length = 64)
    private String attemptId;

    private int totalMarks;
    private double obtainedMarks;
    private int correctAnswers;
    private int wrongAnswers;
    private int pendingManualGrading;

    private double percentage;
    private boolean passed;

    private Instant startedAt;
    private Instant submittedAt;
    private long durationTakenSeconds;

    private int cheatingScore;
    private boolean needsReview;
}
