package com.infobeans.ibnextstep.common;

import com.infobeans.ibnextstep.batch.BatchRepository;
import com.infobeans.ibnextstep.department.DepartmentRepository;
import com.infobeans.ibnextstep.placement.PlacementApplicationRepository;
import com.infobeans.ibnextstep.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api")
public class ChoiceController {
    private final UserRepository users;
    private final BatchRepository batches;
    private final DepartmentRepository departments;
    private final PlacementApplicationRepository applications;

    public record NamedChoice(String id, String name) {}

    @GetMapping("/student/options/batches")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<List<NamedChoice>> myBatches(Authentication authentication) {
        var student = users.findByEmail(authentication.getName()).orElseThrow();
        return ApiResponse.success(batches.findByStudentIdsContaining(student.getId()).stream()
                .map(batch -> new NamedChoice(batch.getId(), batch.getName())).toList());
    }

    @GetMapping("/hr/options/departments")
    @PreAuthorize("hasRole('HR')")
    public ApiResponse<List<NamedChoice>> departments() {
        return ApiResponse.success(departments.findAll().stream()
                .map(dept -> new NamedChoice(dept.getId(), dept.getName())).toList());
    }

    @GetMapping("/admin/options/applications")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<NamedChoice>> applications(@RequestParam String studentId) {
        return ApiResponse.success(applications.findByStudentId(studentId).stream()
                .map(app -> new NamedChoice(app.getId(), app.getCompanyName() + " / " + app.getPlacementTitle()))
                .toList());
    }
}
