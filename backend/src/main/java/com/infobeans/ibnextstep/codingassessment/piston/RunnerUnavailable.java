package com.infobeans.ibnextstep.codingassessment.piston;

public class RunnerUnavailable extends RuntimeException {
    public RunnerUnavailable(Throwable cause) {
        super("Code runner unavailable. Your code could not be evaluated. Please contact your trainer.", cause);
    }
}
