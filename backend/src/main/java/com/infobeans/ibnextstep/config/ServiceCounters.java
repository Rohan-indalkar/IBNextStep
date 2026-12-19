package com.infobeans.ibnextstep.config;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.Map;
import java.util.concurrent.atomic.LongAdder;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.filter.OncePerRequestFilter;
import com.infobeans.ibnextstep.common.ApiResponse;

@org.springframework.stereotype.Component
public class ServiceCounters extends OncePerRequestFilter {
    private final LongAdder requests = new LongAdder();
    private final LongAdder errors = new LongAdder();
    private final LongAdder slow = new LongAdder();

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        long start = System.nanoTime();
        boolean failed = true;
        try {
            chain.doFilter(req,res);
            failed = res.getStatus() >= 500;
        } finally {
            requests.increment();
            if (failed) errors.increment();
            if (System.nanoTime()-start > 2_000_000_000L) slow.increment();
        }
    }


    public ApiResponse<Map<String,Long>> counts() {
        return ApiResponse.success(Map.of("requests",requests.sum(),"errors",errors.sum(),"slow",slow.sum()));
    }
}
