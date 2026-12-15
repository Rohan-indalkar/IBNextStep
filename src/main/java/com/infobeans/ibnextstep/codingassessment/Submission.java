package com.infobeans.ibnextstep.codingassessment;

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
@Table(name = "submission")
public class Submission {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String sessionId;
    @Column(length = 64)
    private String assessmentId;
    @Column(length = 64)
    private String questionId;
    @Column(length = 64)
    private String studentId;

    @Enumerated(EnumType.STRING)
    private ProgrammingLanguage language;
    @Column(columnDefinition = "longtext")
    private String code;

    /** true for "Run" (public test cases only, no marks) — false for "Submit" (public + hidden, marks calculated). */
    private boolean runOnly;

    @Enumerated(EnumType.STRING)
    private SubmissionStatus status;
    private double marksAwarded;

    private Long executionTimeMs;
    private Long memoryUsedKb;
    @Column(columnDefinition = "longtext")
    private String compilationOutput;

    @JdbcTypeCode(SqlTypes.JSON)
    private List<TestCaseResult> testCaseResults;

    private Instant createdAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TestCaseResult {
        private String testCaseId;
        private boolean hidden;
        private boolean passed;
        /** Only populated for public test cases — never leak a hidden test case's actual/expected output to a student. */
        private String actualOutput;
        private String expectedOutput;
    }
}
