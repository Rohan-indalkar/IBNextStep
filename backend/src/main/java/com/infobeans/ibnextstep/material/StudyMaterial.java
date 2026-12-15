package com.infobeans.ibnextstep.material;

import com.infobeans.ibnextstep.user.TrainerType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "study_materials", indexes = {@Index(columnList = "course_id"), @Index(columnList = "status"), @Index(columnList = "created_by_trainer_id")})
public class StudyMaterial {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    // ---------- Basic Information ----------
    private String title;
    @Column(columnDefinition = "longtext")
    private String description;

    @Column(length = 64)
    private String courseId;

    /** Free-text module label within the course (no separate Module catalog exists yet). */
    @Column(columnDefinition = "longtext")
    private String module;

    /** Free-text topic label within the module. */
    private String topic;

    /** Batches this material is assigned to. Empty while still a draft. */
    @Builder.Default
    @JdbcTypeCode(SqlTypes.JSON)
    private List<String> batchIds = List.of();

    @Enumerated(EnumType.STRING)
    private TrainerType skillType;
    @Enumerated(EnumType.STRING)
    private DifficultyLevel difficultyLevel;

    // ---------- Content ----------
    @Enumerated(EnumType.STRING)
    private ContentType contentType;

    /** Uploaded files — supports multiple attachments per material. Empty for link-based content types. */
    @Builder.Default
    @JdbcTypeCode(SqlTypes.JSON)
    private List<MaterialFile> files = List.of();

    /** Used when contentType is VIDEO_LINK or EXTERNAL_RESOURCE_LINK. */
    @Column(columnDefinition = "longtext")
    private String externalUrl;

    // ---------- Access Control ----------
    private LocalDate visibleFrom;
    private LocalDate expiryDate;

    // ---------- Publish Options ----------
    @Enumerated(EnumType.STRING)
    private MaterialStatus status;

    /** Set when status == SCHEDULED; MaterialPublishScheduler flips status to PUBLISHED once this passes. */
    private Instant scheduledAt;

    private Instant publishedAt;

    // ---------- Ownership / audit ----------
    @Column(length = 64)
    private String createdByTrainerId;
    @Column(columnDefinition = "longtext")
    private String createdByTrainerName;

    @Builder.Default
    private long downloadCount = 0;

    @org.hibernate.annotations.CreationTimestamp
    private Instant createdAt;

    @org.hibernate.annotations.UpdateTimestamp
    private Instant updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MaterialFile {
        /** Random UUID, stable reference used in download URLs — never expose the disk path. */
        private String fileId;
        private String originalFileName;
        /** Path on disk relative to the configured storage root. */
        private String storedPath;
        private long fileSizeBytes;
        private String mimeType;
        private Instant uploadedAt;
    }
}
