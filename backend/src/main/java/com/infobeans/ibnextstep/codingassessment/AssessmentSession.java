package com.infobeans.ibnextstep.codingassessment;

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
@Table(name = "assessmentsession")
public class AssessmentSession {

    @Version
    @com.fasterxml.jackson.annotation.JsonIgnore
    private long lockVersion;

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String assessmentId;
    @Column(length = 64)
    private String studentId;
    private int attemptNumber;

    @Enumerated(EnumType.STRING)
    private SessionStatus status;
    private int currentQuestionIndex;

    private Instant startedAt;
    private Instant submittedAt;

    @Column(columnDefinition = "longtext")
    private String ipAddress;
    @Column(columnDefinition = "longtext")
    private String browser;
    @Column(columnDefinition = "longtext")
    private String operatingSystem;

    private int tabSwitchCount;
    private int windowMinimizedCount;
    private int fullscreenExitCount;
    private int copyAttemptCount;
    private int pasteAttemptCount;
    private int devToolsOpenedCount;

    private double totalMarksAwarded;
    private int cheatingScore;
    private boolean needsReview;

    /** questionId -> the student's in-progress code for that question, saved via "Save Draft" without being compiled/graded. */
    @JdbcTypeCode(SqlTypes.JSON)
    private java.util.Map<String, DraftCode> drafts;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DraftCode {
        private ProgrammingLanguage language;
        private String code;
        private Instant savedAt;
    }
}
