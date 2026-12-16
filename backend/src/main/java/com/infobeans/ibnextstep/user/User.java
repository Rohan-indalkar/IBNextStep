package com.infobeans.ibnextstep.user;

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
@Table(name = "users")
public class User {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(columnDefinition = "longtext")
    private String firstName;
    @Column(columnDefinition = "longtext")
    private String lastName;

    @Column(unique = true, length = 255)
    private String email;

    /** BCrypt-hashed. Never returned in any response DTO. */
    @Column(columnDefinition = "longtext")
    private String password;

    @Enumerated(EnumType.STRING)
    private Role role;

    /** Only set when role == TRAINER. */
    @Enumerated(EnumType.STRING)
    private TrainerType trainerType;

    @Enumerated(EnumType.STRING)
    private UserStatus status;

    // --- Department linkage (Admin's Org Settings) ---
    @Column(length = 64)
    private String departmentId;


    // --- Password reset / OTP tracking ---
    @Column(columnDefinition = "longtext")
    private String otpCode;
    private Instant otpExpiry;
    @Enumerated(EnumType.STRING)
    private OtpPurpose otpPurpose;

    @Column(name = "two_factor_enabled", nullable = false)
    private boolean twoFactorEnabled;

    private boolean mustChangePassword;

    // --- Placement readiness (rolling score fed by mock interviews today;
    // will incorporate quizzes/assignments once those modules publish
    // scores too). Only meaningful when role == STUDENT. ---
    private Double placementReadinessScore;
    private Instant placementReadinessScoreUpdatedAt;

    @org.hibernate.annotations.CreationTimestamp
    private Instant createdAt;

    @org.hibernate.annotations.UpdateTimestamp
    private Instant updatedAt;

    public enum OtpPurpose {
        LOGIN_2FA,
        PASSWORD_RESET
    }
}