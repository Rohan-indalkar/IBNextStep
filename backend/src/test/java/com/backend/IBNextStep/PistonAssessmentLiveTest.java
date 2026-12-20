package com.backend.IBNextStep;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.infobeans.ibnextstep.IbNextStepApplication;
import com.infobeans.ibnextstep.codingassessment.*;
import com.infobeans.ibnextstep.user.*;
import jakarta.persistence.EntityManager;
import java.util.*;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.hamcrest.Matchers.equalToIgnoringWhiteSpace;

@SpringBootTest(classes = IbNextStepApplication.class)
@AutoConfigureMockMvc
@Transactional
@EnabledIfSystemProperty(named = "piston.live", matches = "true")
class PistonAssessmentLiveTest {
    @Autowired EntityManager db;
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;

    @ParameterizedTest
    @EnumSource(value = ProgrammingLanguage.class, names = {"JAVA", "PYTHON3"})
    @WithMockUser(username = "runner-check@example.test", roles = "STUDENT")
    void runPublicCase(ProgrammingLanguage language) throws Exception {
        var student = User.builder().email("runner-check@example.test").role(Role.STUDENT)
                .firstName("Runner").lastName("Test").password("disabled").status(UserStatus.ACTIVE).build();
        db.persist(student);
        var now = java.time.Instant.now();
        var exam = Assessment.builder().title("Live execution").status(AssessmentStatus.PUBLISHED)
                .durationMinutes(60).startTime(now.minusSeconds(60)).endTime(now.plusSeconds(3600))
                .allowedLanguages(List.of(language)).maxAttempts(1).build();
        db.persist(exam);
        String id = exam.getId();
        db.persist(AssessmentSession.builder().studentId(student.getId()).assessmentId(id)
                .startedAt(now).attemptNumber(1).status(SessionStatus.IN_PROGRESS).build());
        var question = CodingQuestion.builder().assessmentId(id).title("Double the input")
                .allowedLanguages(List.of(language)).timeLimitSeconds(2).memoryLimitMb(256).build();
        db.persist(question);
        db.persist(TestCase.builder().questionId(question.getId()).input("21\n").expectedOutput("42").build());
        db.flush();
        String code = language == ProgrammingLanguage.JAVA
                ? "public class Main {public static void main(String[] args){System.out.println(new java.util.Scanner(System.in).nextInt()*2);}}"
                : "print(int(input())*2)";
        mvc.perform(post("/api/student/assessments/{id}/questions/{qid}/run", id, question.getId())
                .contentType("application/json").content(mapper.writeValueAsBytes(Map.of("language",language,"code",code))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.compiled").value(true))
                .andExpect(jsonPath("$.data.results[0].actualOutput").value(equalToIgnoringWhiteSpace("42")))
                .andExpect(jsonPath("$.data.results[0].passed").value(true));
        db.flush();
    }
}
