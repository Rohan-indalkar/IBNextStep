package com.infobeans.ibnextstep.quiz;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.List;

/** One document per question per attempt — this is what powers "Question Wise Analysis" on the trainer dashboard. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "quiz_answer")
public class QuizAnswer {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String attemptId;
    @Column(length = 64)
    private String quizId;
    @Column(length = 64)
    private String studentId;
    @Column(length = 64)
    private String questionBankId;
    @Column(columnDefinition = "longtext")
    private String questionText;

    @JdbcTypeCode(SqlTypes.JSON)
    private List<String> studentAnswer;
    private boolean correct;
    private double marksAwarded;
    private boolean pendingManualReview;
}
