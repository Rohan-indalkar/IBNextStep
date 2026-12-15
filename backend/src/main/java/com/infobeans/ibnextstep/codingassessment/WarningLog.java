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
@Table(name = "warninglog")
public class WarningLog {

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
    private WarningType type;
    private int warningNumber;

    private Instant occurredAt;
}
