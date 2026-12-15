package com.infobeans.ibnextstep.notification;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

/**
 * One document per browser/device a user has granted notification
 * permission on. A user can have several (phone + laptop + a second
 * browser) — all of them get pushed to.
 *
 * endpoint/p256dh/auth come straight from the browser's
 * PushSubscription.toJSON() on the frontend; they're opaque to us,
 * just passed through to the web-push library at send time.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "push_subscriptions", indexes = {@Index(columnList = "user_id")})
public class PushSubscription {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String userId;

    @Column(unique = true, length = 750)
    private String endpoint;

    @Column(columnDefinition = "longtext")
    private String p256dh;
    @Column(columnDefinition = "longtext")
    private String auth;

    private Instant createdAt;
}