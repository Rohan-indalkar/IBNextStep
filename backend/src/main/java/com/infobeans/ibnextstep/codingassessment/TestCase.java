package com.infobeans.ibnextstep.codingassessment;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** "Hidden Test Cases must never be returned in Student APIs" — enforced by DTO mapping in the controller layer, never by hiding the field here. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "testcase")
public class TestCase {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @Column(length = 64)
    private String questionId;
    @Column(columnDefinition = "longtext")
    private String input;
    @Column(columnDefinition = "longtext")
    private String expectedOutput;
    private boolean hidden;
}
