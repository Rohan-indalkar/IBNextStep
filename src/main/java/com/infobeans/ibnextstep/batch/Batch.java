package com.infobeans.ibnextstep.batch;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "batches")
public class Batch {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    private String name;
    @Column(length = 64)
    private String courseId;

    @Column(length = 64)
    private String technicalTrainerId;
    @Column(length = 64)
    private String softSkillTrainerId;

    @Builder.Default
    @JdbcTypeCode(SqlTypes.JSON)
    private List<String> studentIds = List.of();

    private LocalDate startDate;
    private LocalDate endDate;

    @Enumerated(EnumType.STRING)
    private BatchStatus status;

    @Builder.Default
    @JdbcTypeCode(SqlTypes.JSON)
    private List<TimetableEntry> timetable = List.of();

    @org.hibernate.annotations.CreationTimestamp
    private Instant createdAt;

    public enum BatchStatus {
        ACTIVE,
        INACTIVE
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TimetableEntry {
        private LocalDate date;
        private String topic;
        private String trainerId;
    }
}
