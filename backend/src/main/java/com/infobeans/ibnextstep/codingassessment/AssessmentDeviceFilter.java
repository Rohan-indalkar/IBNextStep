package com.infobeans.ibnextstep.codingassessment;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class AssessmentDeviceFilter extends OncePerRequestFilter {
    private static final Pattern MOBILE = Pattern.compile("android|mobile|ipad|iphone|ipod|tablet|silk/|kindle", Pattern.CASE_INSENSITIVE);

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        String agent = request.getHeader("User-Agent");
        if (!"OPTIONS".equals(request.getMethod()) && path.startsWith("/api/student/assessments/")
                && !path.endsWith("/review") && ("?1".equals(request.getHeader("Sec-CH-UA-Mobile"))
                || (agent != null && MOBILE.matcher(agent).find()))) {
            response.setStatus(403);
            response.setContentType("application/json");
            response.getWriter().write("{\"success\":false,\"message\":\"Use a laptop or desktop for coding assessments.\"}");
            return;
        }
        chain.doFilter(request, response);
    }
}
