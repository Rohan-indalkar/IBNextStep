package com.infobeans.ibnextstep.course;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "courses")
public class Course {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    private String name;
    @Column(columnDefinition = "longtext")
    private String description;

    @Builder.Default
    @JdbcTypeCode(SqlTypes.JSON)
    private List<String> skillIds = List.of();

    private boolean active;

    @org.hibernate.annotations.CreationTimestamp
    private Instant createdAt;
}
