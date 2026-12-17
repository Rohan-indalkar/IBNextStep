package com.infobeans.ibnextstep.aimentor;

import com.infobeans.ibnextstep.user.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;
import static org.mockito.Mockito.*;
import static org.assertj.core.api.Assertions.*;

@SpringBootTest(properties="app.storage.upload-dir=target/test-uploads")
@EnabledIfEnvironmentVariable(named="MYSQL_URL", matches=".*/ib_test([?].*)?")
@Transactional
class MentorTest {
    @Autowired MentorController api;
    @Autowired StudentTools tools;
    @Autowired UserRepository users;
    @Autowired JdbcTemplate db;
    @MockitoBean GeminiMentor gemini;

    @Test @WithMockUser(roles="STUDENT")
    void ownershipAndAssessment() throws Exception {
        var a = new UsernamePasswordAuthenticationToken("one@example.test",null);
        var b = new UsernamePasswordAuthenticationToken("two@example.test",null);
        var student = users.saveAndFlush(User.builder().email(a.getName()).role(Role.STUDENT).build());
        users.saveAndFlush(User.builder().email(b.getName()).role(Role.STUDENT).build());
        for (var name : StudentTools.TOOLS.keySet()) assertThat(tools.read(name, student)).isNotNull();
        when(gemini.answer(any(),eq(true),any(),any())).thenReturn("My answer");
        var response = new MockHttpServletResponse();
        api.chat(a,new MentorController.Request(null,"Question",true),response);
        assertThat(response.getContentAsString()).contains("done");
        String id = db.queryForObject("select id from ai_conversations where student_id=?",String.class,student.getId());
        api.delete(b,id);
        assertThat(api.messages(a,id).toString()).contains("My answer");
        assertThat(api.messages(b,id).toString()).doesNotContain("My answer");
        var blocked = new MockHttpServletResponse();
        api.chat(b,new MentorController.Request(id,"Question",true),blocked);
        assertThat(blocked.getContentAsString()).contains("unavailable");
        db.update("""
            insert into quiz_attempt(id,student_id,status,cheating_score,copy_attempt_count,fullscreen_exit_count,
            needs_review,paste_attempt_count,right_click_attempt_count,tab_switch_count)
            values('quiz-test',?,'IN_PROGRESS',0,0,0,0,0,0,0)
            """,student.getId());
        var exam = new MockHttpServletResponse();
        api.chat(a,new MentorController.Request(id,"Help",true),exam);
        assertThat(exam.getContentAsString()).contains("paused");
        assertThat(api.history(a).toString()).contains("paused");
        api.delete(a,id);
        assertThat(db.queryForObject("select count(*) from ai_messages where conversation_id=?",Integer.class,id)).isZero();
        verify(gemini,times(1)).answer(any(),anyBoolean(),any(),any());
    }

    @Test @WithMockUser(roles="TRAINER")
    void deniesOtherRoles() {
        assertThatThrownBy(() -> api.history(null)).isInstanceOf(org.springframework.security.access.AccessDeniedException.class);
    }
}
