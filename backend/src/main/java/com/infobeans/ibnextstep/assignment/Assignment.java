package com.infobeans.ibnextstep.assignment;

import com.infobeans.ibnextstep.material.DifficultyLevel;
import com.infobeans.ibnextstep.material.StudyMaterial;
import com.infobeans.ibnextstep.user.TrainerType;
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
 * A practice assignment — trainer supplies either typed interview-style
 * questions (manually or AI-generated via Gemini), a reference PDF, or
 * both. Reuses StudyMaterial.MaterialFile for attachments so file storage
 * behaves identically to the Study Material module.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "assignments", indexes = {@Index(columnList = "status"), @Index(columnList = "created_by_trainer_id")})
public class Assignment {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    private String title;
    @Column(columnDefinition = "longtext")
    private String description;

    @Column(length = 64)
    private String courseId;
    @Column(columnDefinition = "longtext")
    private String module;
    private String topic;
    @Enumerated(EnumType.STRING)
    private TrainerType skillType;
    @Enumerated(EnumType.STRING)
    private DifficultyLevel difficultyLevel;

    @Builder.Default
    @JdbcTypeCode(SqlTypes.JSON)
    private List<String> batchIds = List.of();

    /** Typed prompts — may be empty if the assignment is purely a reference PDF. */
    @Builder.Default
    @JdbcTypeCode(SqlTypes.JSON)
    private List<AssignmentQuestion> questions = List.of();

    /** Reference material (e.g. a PDF of interview questions) trainer attached. */
    @Builder.Default
    @JdbcTypeCode(SqlTypes.JSON)
    private List<StudyMaterial.MaterialFile> referenceFiles = List.of();

    private boolean generatedByAI;
    @Column(columnDefinition = "longtext")
    private String aiPrompt;

    private Instant dueDate;

    @Enumerated(EnumType.STRING)
    private AssignmentStatus status;
    private Instant scheduledAt;
    private Instant publishedAt;

    @Column(length = 64)
    private String createdByTrainerId;
    @Column(columnDefinition = "longtext")
    private String createdByTrainerName;

    @org.hibernate.annotations.CreationTimestamp
    private Instant createdAt;
    @org.hibernate.annotations.UpdateTimestamp
    private Instant updatedAt;
}
