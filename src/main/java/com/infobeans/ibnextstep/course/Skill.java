package com.infobeans.ibnextstep.course;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "skills")
public class Skill {
    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;
    private String name;
    @Column(columnDefinition = "longtext")
    private String description;
}
