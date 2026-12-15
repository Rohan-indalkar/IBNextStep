package com.infobeans.ibnextstep.quiz;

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
@Table(name = "quiz_violation")
public class QuizViolation {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String attemptId;
    @Column(length = 64)
    private String quizId;
    @Column(length = 64)
    private String studentId;

    @Enumerated(EnumType.STRING)
    private ViolationType type;
    /** Which warning number this was for its type (1st, 2nd, 3rd -> triggers auto-submit). */
    private int warningNumber;

    private Instant occurredAt;
}
