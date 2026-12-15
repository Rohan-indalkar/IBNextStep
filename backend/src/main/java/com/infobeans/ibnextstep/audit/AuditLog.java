package com.infobeans.ibnextstep.audit;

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
@Table(name = "audit_logs")
public class AuditLog 
{

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String userId;
    private String userEmail;
    @Column(columnDefinition = "longtext")
    private String role;

    private String action;

    @Column(columnDefinition = "longtext")
    private String details;

    @Column(columnDefinition = "longtext")
    private String ipAddress;

    private Instant timestamp;
}
