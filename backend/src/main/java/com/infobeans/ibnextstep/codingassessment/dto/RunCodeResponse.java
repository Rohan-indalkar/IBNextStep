package com.infobeans.ibnextstep.codingassessment.dto;

import com.infobeans.ibnextstep.codingassessment.SubmissionStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.util.List;

/** Public test feedback for a trial run. Only a submission can earn marks. */
@Data
@Builder
@AllArgsConstructor
public class RunCodeResponse {
    private boolean compiled;
    private String compilationOutput;
    private Long executionTimeMs;
    private List<PublicCaseOutcome> results;

    @Data
    @Builder
    @AllArgsConstructor
    public static class PublicCaseOutcome {
        private String testCaseId;
        private String input;
        private String expectedOutput;
        private String actualOutput;
        private SubmissionStatus status;
        private String errorOutput;
        private boolean passed;
    }
}
