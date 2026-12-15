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
@Table(name = "codingquestion")
public class CodingQuestion {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String assessmentId;

    private String title;
    @Column(columnDefinition = "longtext")
    private String problemStatement;
    @Column(columnDefinition = "longtext")
    private String inputFormat;
    @Column(columnDefinition = "longtext")
    private String outputFormat;
    @Column(columnDefinition = "longtext")
    private String constraints;
    @JdbcTypeCode(SqlTypes.JSON)
    private List<Example> examples;

    @Enumerated(EnumType.STRING)
    private CodingDifficulty difficulty;
    private int marks;
    private int timeLimitSeconds;
    private int memoryLimitMb;
    @JdbcTypeCode(SqlTypes.JSON)
    private List<ProgrammingLanguage> allowedLanguages;

    private int order;

    private boolean aiGenerated;
    private Instant createdAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Example {
        private String input;
        private String output;
        private String explanation;
    }
}
