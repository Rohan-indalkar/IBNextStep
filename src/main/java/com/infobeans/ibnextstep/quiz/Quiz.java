package com.infobeans.ibnextstep.quiz;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "quiz")
public class Quiz {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    private String title;
    @Column(columnDefinition = "longtext")
    private String prompt;
    private String topic;
    @JdbcTypeCode(SqlTypes.JSON)
    private List<String> subTopics;
    @Enumerated(EnumType.STRING)
    private Difficulty difficulty;
    private int questionCount;
    private int durationMinutes;
    private double passingPercentage;
    @Column(length = 64)
    private String batchId;
    @Column(columnDefinition = "longtext")
    private String language;
    @JdbcTypeCode(SqlTypes.JSON)
    private List<QuestionType> questionTypes;

    /** Snapshot copies — editing these never touches the underlying Question Bank entry, and vice versa. */
    @JdbcTypeCode(SqlTypes.JSON)
    private List<QuizQuestionEntry> questions;

    @Enumerated(EnumType.STRING)
    private QuizStatus status;
    private Instant scheduledAt;

    @Column(length = 64)
    private String trainerId;
    private Instant createdAt;
    private Instant updatedAt;
    private Instant publishedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class QuizQuestionEntry {
        /** Traceability back to the Question Bank entry this was generated/copied from. Null if added manually with no bank record. */
        private String questionBankId;
        private Question question;
        private int order;
    }
}
