package com.infobeans.ibnextstep.placement;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

/**
 * A recruiting organization HR onboards before creating placement drives
 * for it. Deactivating a company (rather than deleting it) preserves the
 * history of past drives run against it.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "companies", indexes = {@Index(columnList = "name")})
public class Company {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    private String name;

    @Column(columnDefinition = "longtext")
    private String description;
    @Column(columnDefinition = "longtext")
    private String industry;
    @Column(columnDefinition = "longtext")
    private String location;
    @Column(columnDefinition = "longtext")
    private String websiteUrl;

    /** Relative path from FileStorageService — same pattern used elsewhere in the app. */
    @Column(columnDefinition = "longtext")
    private String logoPath;

    @Builder.Default
    private boolean active = true;

    @Column(length = 64)
    private String createdByHrId;
    @Column(columnDefinition = "longtext")
    private String createdByHrName;

    @org.hibernate.annotations.CreationTimestamp
    private Instant createdAt;
    @org.hibernate.annotations.UpdateTimestamp
    private Instant updatedAt;
}
