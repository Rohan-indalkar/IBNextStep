package com.backend.IBNextStep;

import com.infobeans.ibnextstep.codingassessment.AssessmentDeviceFilter;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import static org.assertj.core.api.Assertions.assertThat;

class AssessmentDeviceFilterTest {
    private int status(String method, String path, String agent, String hint) throws Exception {
        var request = new MockHttpServletRequest(method, "/api/student/assessments" + path);
        request.addHeader("User-Agent", agent);
        request.addHeader("Sec-CH-UA-Mobile", hint);
        var response = new MockHttpServletResponse();
        new AssessmentDeviceFilter().doFilter(request, response, new MockFilterChain());
        return response.getStatus();
    }

    @Test void mobileCanBrowseButNotAttempt() throws Exception {
        assertThat(status("GET","","Android","?1")).isEqualTo(200);
        assertThat(status("GET","/a/review","iPhone","?1")).isEqualTo(200);
        assertThat(status("POST","/a/start","Android","?0")).isEqualTo(403);
        assertThat(status("POST","/a/questions/q/submit","Chrome","?1")).isEqualTo(403);
        assertThat(status("GET","/a/questions/q","iPad","?0")).isEqualTo(403);
        assertThat(status("POST","/a/start","Windows","?0")).isEqualTo(200);
    }
}