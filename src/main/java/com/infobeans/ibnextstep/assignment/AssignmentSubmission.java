package com.infobeans.ibnextstep.assignment;

import com.infobeans.ibnextstep.material.StudyMaterial;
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
@Table(name = "assignment_submissions", indexes = {@Index(columnList = "assignment_id"), @Index(columnList = "student_id"), @Index(columnList = "status")})
public class AssignmentSubmission {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String assignmentId;

    @Column(length = 64)
    private String studentId;
    @Column(columnDefinition = "longtext")
    private String studentName;
    @Column(length = 64)
    private String batchId;

    /** One entry per question; questionId is null for a general (PDF-only) submission. */
    @Builder.Default
    @JdbcTypeCode(SqlTypes.JSON)
    private List<AnswerEntry> answers = List.of();

    @Enumerated(EnumType.STRING)
    private AssignmentSubmissionStatus status;
    private Instant submittedAt;

    // Practice feedback — no numeric score by design, just qualitative rating + comments.
    @Column(columnDefinition = "longtext")
    private String feedback;
    /** 1-5 stars. */
    private Integer rating;
    private Instant gradedAt;
    @Column(length = 64)
    private String gradedByTrainerId;

    @org.hibernate.annotations.CreationTimestamp
    private Instant createdAt;
    @org.hibernate.annotations.UpdateTimestamp
    private Instant updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AnswerEntry {
        private String questionId;
        private String textAnswer;
        @Builder.Default
        private List<StudyMaterial.MaterialFile> files = List.of();
    }
}
