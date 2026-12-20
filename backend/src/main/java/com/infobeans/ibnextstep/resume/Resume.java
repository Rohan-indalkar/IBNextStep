package com.infobeans.ibnextstep.resume;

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
 * One document per student. Every re-upload after "Needs Changes" appends a
 * new ResumeVersion rather than overwriting — so the full review history
 * (suggestions, score, who reviewed it, when) is preserved across rounds.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "resumes")
public class Resume {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String studentId;

    @jakarta.persistence.Transient
    private String studentName;

    /** Status of the LATEST version — mirrors versions.get(versions.size()-1).status for fast filtering/queries. */
    @Enumerated(EnumType.STRING)
    private ResumeStatus currentStatus;

    @JdbcTypeCode(SqlTypes.JSON)
    private List<ResumeVersion> versions;

    private Instant createdAt;
    private Instant updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ResumeVersion {
        private int versionNumber;
        private String filePath;
        private String fileName;
        private Instant uploadedAt;

        // Review outcome for THIS specific version — null until a trainer reviews it.
        private String suggestions;
        private Double score;
        private ResumeStatus status;
        private String reviewedByTrainerId;
        private String reviewedByTrainerName;
        private Instant reviewedAt;

        // AI analysis for THIS version — cached so re-viewing doesn't re-call Gemini.
        // Cleared implicitly by never being copied to the next version's builder,
        // so a fresh re-upload always starts with no stale analysis.
        private ResumeAiAnalysis aiAnalysis;
    }
}
