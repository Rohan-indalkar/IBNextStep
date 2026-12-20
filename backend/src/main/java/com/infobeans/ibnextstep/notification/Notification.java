package com.infobeans.ibnextstep.notification;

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
@Table(name = "notifications")
public class Notification {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String recipientUserId;
    private String title;
    private String destination;
    @Column(columnDefinition = "longtext")
    private String message;

    @Column(length = 64)
    private String senderUserId;
    @Column(columnDefinition = "longtext")
    private String senderRole;

    private boolean read;

    private Instant createdAt;
}
