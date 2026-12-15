package com.infobeans.ibnextstep.attendance;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;

/**
 * One record per (batch, student, date). Marked/edited by a trainer,
 * read-only for the student it belongs to.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "attendance_records", uniqueConstraints = @UniqueConstraint(columnNames = {"batch_id","student_id","date"}))
public class AttendanceRecord {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String batchId;
    @Column(length = 64)
    private String studentId;

    /** Trainer who last created/updated this entry. */
    @Column(length = 64)
    private String markedByTrainerId;

    private LocalDate date;
    @Enumerated(EnumType.STRING)
    private AttendanceStatus status;

    @Column(columnDefinition = "longtext")
    private String remarks;

    @org.hibernate.annotations.CreationTimestamp
    private Instant createdAt;

    @org.hibernate.annotations.UpdateTimestamp
    private Instant updatedAt;
}
