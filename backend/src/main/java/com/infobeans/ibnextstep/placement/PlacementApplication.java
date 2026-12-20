package com.infobeans.ibnextstep.placement;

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
 * One record per student who applies to a campus {@link Placement}.
 * Off-campus placements never create these — students just view/download/
 * open the external link.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "placement_applications", indexes = {@Index(columnList = "placement_id"), @Index(columnList = "student_id"), @Index(columnList = "status")})
public class PlacementApplication {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String placementId;
    /** Denormalized so HR filters/lists don't need a join back to Placement for every row. */
    @Column(length = 64)
    private String companyId;
    @Column(columnDefinition = "longtext")
    private String companyName;
    @Column(columnDefinition = "longtext")
    private String placementTitle;

    @Column(length = 64)
    private String studentId;
    @Column(columnDefinition = "longtext")
    private String studentName;
    private String studentEmail;
    /** Denormalized from User.departmentId at apply time — powers the HR "Department"/"Branch" filter. */
    @Column(length = 64)
    private String departmentId;
    @Column(columnDefinition = "longtext")
    private String departmentName;

    @Enumerated(EnumType.STRING)
    private PlacementApplicationStatus status;

    @Builder.Default
    @JdbcTypeCode(SqlTypes.JSON)
    private List<InterviewRoundInstance> rounds = List.of();

    /** Index into rounds of the round currently in progress; -1 if none scheduled yet. */
    @Builder.Default
    private int currentRoundIndex = -1;

    private Instant appliedAt;
    private Instant shortlistedAt;
    private Instant rejectedAt;
    @Column(columnDefinition = "longtext")
    private String rejectionReason;
    private Instant selectedAt;
    private String offerResponse;
    private Instant respondedAt;
    @Column(length=512)
    private String offerFile;
    private Instant offeredAt;
    private Instant joinedAt;
    @Column(length = 64)
    private String outcomeRecordedBy;

    @org.hibernate.annotations.CreationTimestamp
    private Instant createdAt;
    @org.hibernate.annotations.UpdateTimestamp
    private Instant updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class InterviewRoundInstance {
        private int roundNumber;
        private String roundType;

        private Instant scheduledAt;
        private Integer durationMinutes;
        private String venue;
        private String meetingLink;
        private String remarks;

        @Builder.Default
        private InterviewRoundStatus status = InterviewRoundStatus.SCHEDULED;
        @Builder.Default
        private InterviewRoundResult result = InterviewRoundResult.PENDING;
        private String resultRemarks;

        private Instant updatedAt;
    }
}
