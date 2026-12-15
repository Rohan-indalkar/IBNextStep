package com.infobeans.ibnextstep.quiz;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface QuestionBankRepository extends JpaRepository<QuestionBankItem, String> {

    Page<QuestionBankItem> findByTopicIgnoreCase(String topic, Pageable pageable);

    default Page<QuestionBankItem> findByQuestion_Difficulty(Difficulty difficulty, Pageable pageable) {
        return searchDifficulty(difficulty.name(), pageable);
    }

    @Query(value = "select * from question_bank where json_unquote(json_extract(question,'$.difficulty'))=?1", nativeQuery = true)
    Page<QuestionBankItem> searchDifficulty(String difficulty, Pageable pageable);

    Page<QuestionBankItem> findByTechnologyIgnoreCase(String technology, Pageable pageable);

    Page<QuestionBankItem> findByCompanyIgnoreCase(String company, Pageable pageable);

    @Query(value = "select * from question_bank where json_contains(tags,json_quote(?1))", nativeQuery = true)
    Page<QuestionBankItem> findByTag(String tag, Pageable pageable);
}
