package com.infobeans.ibnextstep.aimentor;

import com.infobeans.ibnextstep.user.User;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.test.util.ReflectionTestUtils;
import java.util.*;
import static org.mockito.Mockito.*;
import static org.assertj.core.api.Assertions.assertThat;

@EnabledIfEnvironmentVariable(named="MENTOR_LIVE",matches="true")
class MentorLiveTest {
    @Test void syntheticAttendance() throws Exception {
        var tools = mock(StudentTools.class);
        var student = User.builder().build();
        when(tools.read("attendance",student)).thenReturn(Map.of("percentage",83));
        var ai = new GeminiMentor(new ObjectMapper(),tools);
        ReflectionTestUtils.setField(ai,"key",System.getenv("GEMINI_API_KEY"));
        var props = new Properties();
        try (var stream = getClass().getResourceAsStream("/application.properties")) { props.load(stream); }
        ReflectionTestUtils.setField(ai,"model",props.getProperty("app.gemini.model"));
        var content = new ArrayList<Object>();
        content.add(GeminiMentor.content("user","Use the attendance tool. What is my attendance percentage? Reply with just the number."));
        var text = new StringBuilder();
        ai.answer(student,true,content,(type,value)->{if(type.equals("delta"))text.append(value);});
        verify(tools).read("attendance",student);
        assertThat(text.toString()).contains("83");
    }
}
