package com.infobeans.ibnextstep.health;

import com.infobeans.ibnextstep.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/health")
@RequiredArgsConstructor
public class HealthController {

    private final JdbcTemplate jdbc;

    @GetMapping
    public ApiResponse<Map<String, String>> health() {
        String databaseStatus;
        try {
            jdbc.queryForObject("SELECT 1", Integer.class);
            databaseStatus = "UP";
        } catch (Exception e) {
            databaseStatus = "DOWN";
        }
        return ApiResponse.success(Map.of("app", "UP", "mysql", databaseStatus));
    }
}
