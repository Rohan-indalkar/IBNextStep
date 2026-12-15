package com.infobeans.ibnextstep.quiz;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;

/** "Every AI generated question should automatically be stored in Question Bank." */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "question_bank")
public class QuestionBankItem {

    @Id
    @org.hibernate.annotations.UuidGenerator
    @Column(length = 64)
    private String id;

    @JdbcTypeCode(SqlTypes.JSON)
    private Question question;

    private String topic;
    @JdbcTypeCode(SqlTypes.JSON)
    private List<String> subTopics;
    @Column(columnDefinition = "longtext")
    private String technology;
    @Column(columnDefinition = "longtext")
    private String company;
    @JdbcTypeCode(SqlTypes.JSON)
    private List<String> tags;

    @Column(length = 64)
    private String generatedByTrainerId;
    /** true if AI-generated; false if a trainer manually added/edited it into the bank. */
    private boolean aiGenerated;

    private Instant createdAt;
}
