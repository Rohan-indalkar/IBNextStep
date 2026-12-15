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
@Table(name = "activitylog")
public class ActivityLog {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String sessionId;
    @Column(length = 64)
    private String assessmentId;
    @Column(length = 64)
    private String studentId;

    @Enumerated(EnumType.STRING)
    private ActivityAction action;
    @Column(columnDefinition = "longtext")
    private String details;

    private Instant timestamp;
    @Column(columnDefinition = "longtext")
    private String ipAddress;
    @Column(columnDefinition = "longtext")
    private String browser;
    @Column(columnDefinition = "longtext")
    private String operatingSystem;
}
