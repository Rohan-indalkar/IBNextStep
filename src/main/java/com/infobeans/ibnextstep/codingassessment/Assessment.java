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
@Table(name = "assessment")
public class Assessment {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    private String title;
    @Column(columnDefinition = "longtext")
    private String description;
    @Column(length = 64)
    private String batchId;

    private int durationMinutes;
    private Instant startTime;
    private Instant endTime;

    private double passingMarks;
    private int maxAttempts;
    @JdbcTypeCode(SqlTypes.JSON)
    private List<ProgrammingLanguage> allowedLanguages;

    @Enumerated(EnumType.STRING)
    private AssessmentStatus status;

    /** Ordered references into the CodingQuestion collection — questions live as their own top-level documents, not embedded. */
    @JdbcTypeCode(SqlTypes.JSON)
    private List<String> questionIds;

    @Column(length = 64)
    private String trainerId;
    private Instant createdAt;
    private Instant updatedAt;
    private Instant publishedAt;
}
