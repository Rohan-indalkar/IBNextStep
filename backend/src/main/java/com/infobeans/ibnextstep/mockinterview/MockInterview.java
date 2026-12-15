package com.infobeans.ibnextstep.mockinterview;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;

/**
 * One record per student per interview slot. "Select Student(s)" on the
 * create form fans out into one MockInterview per student (same batch,
 * type, time and meeting link) so each gets an independent evaluation.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "mock_interviews", indexes = {@Index(columnList = "batch_id"), @Index(columnList = "student_id"), @Index(columnList = "trainer_id"), @Index(columnList = "status")})
public class MockInterview {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String batchId;

    @Column(length = 64)
    private String studentId;
    @Column(columnDefinition = "longtext")
    private String studentName;

    @Column(length = 64)
    private String trainerId;
    @Column(columnDefinition = "longtext")
    private String trainerName;

    @Enumerated(EnumType.STRING)
    private InterviewType interviewType;

    private Instant scheduledAt;
    @Builder.Default
    private int durationMinutes = 30;

    @Column(columnDefinition = "longtext")
    private String meetingLink;

    /** Trainer's note sent along with the invite email/notification. */
    @Column(columnDefinition = "longtext")
    private String notes;

    @Enumerated(EnumType.STRING)
    private MockInterviewStatus status;

    @Column(columnDefinition = "longtext")
    private String cancellationReason;

    @JdbcTypeCode(SqlTypes.JSON)
    private Evaluation evaluation;

    private Instant publishedAt;

    @org.hibernate.annotations.CreationTimestamp
    private Instant createdAt;

    @org.hibernate.annotations.UpdateTimestamp
    private Instant updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Evaluation {
        /** Parameter name -> score out of 10, e.g. "Problem Solving": 7, "Communication": 8. */
        @Builder.Default
        private java.util.Map<String, Integer> scores = java.util.Map.of();

        @Builder.Default
        private List<String> strengths = List.of();
        @Builder.Default
        private List<String> weaknesses = List.of();
        @Builder.Default
        private List<String> improvementSuggestions = List.of();
        private String additionalComments;

        /** Average of `scores`, out of 10, rounded to 1 decimal. */
        private Double overallRating;

        private Instant evaluatedAt;
        private String evaluatedByTrainerId;
    }
}
