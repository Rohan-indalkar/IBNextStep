package com.infobeans.ibnextstep.config;

import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import com.infobeans.ibnextstep.common.ApiResponse;

@RestController
@RequiredArgsConstructor
public class ServiceMonitorController {
    private final ServiceCounters counters;
    @GetMapping("/api/admin/service-counters")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Map<String,Long>> counts() {
        return counters.counts();
    }
}
