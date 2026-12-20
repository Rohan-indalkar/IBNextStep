package com.infobeans.ibnextstep.codingassessment;

import com.infobeans.ibnextstep.codingassessment.piston.PistonClient;
import com.infobeans.ibnextstep.codingassessment.piston.PistonResult;
import com.infobeans.ibnextstep.common.exception.BadRequestException;
import org.junit.jupiter.api.Test;

import java.util.List;

import static com.infobeans.ibnextstep.codingassessment.ProgrammingLanguage.JAVA;
import static com.infobeans.ibnextstep.codingassessment.ProgrammingLanguage.PYTHON3;
import static com.infobeans.ibnextstep.codingassessment.SubmissionStatus.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class CodeExecutionServiceTest {
    private final PistonClient client = mock(PistonClient.class);
    private final CodeExecutionService execution = new CodeExecutionService(client);

    private CodeExecutionService.CaseExecution run(ProgrammingLanguage language, PistonResult result, boolean hidden) {
        TestCase test = TestCase.builder().input("input").expectedOutput("42").hidden(hidden).build();
        when(client.execute(language, "source", "input", 5, 256)).thenReturn(result);
        return execution.runAgainstCase(language, "source", test, 5, 256);
    }

    @Test
    void noTestsCannotCountAsAnAcceptedSolution() {
        assertThrows(BadRequestException.class, () -> execution.runAgainstCases(JAVA, "source", List.of(), 5, 256));
    }

    @Test
    void javaSourceFileErrorsAppearInTheRunStage() {
        String message = "Main.java:1: error: ';' expected\nerror: compilation failed\n";
        var outcome = run(JAVA, PistonResult.builder().runCode(1).stderr(message).build(), false);
        assertEquals(COMPILATION_ERROR, outcome.status());
        assertEquals(message, outcome.compileOutput());
        assertNull(outcome.errorOutput());
        assertFalse(outcome.passed());
    }

    @Test
    void separateCompilerErrorsRemainVisible() {
        var outcome = run(JAVA, PistonResult.builder().compileStagePresent(true)
                .compileCode(1).compileOutput("javac: missing symbol").build(), false);
        assertEquals(COMPILATION_ERROR, outcome.status());
        assertEquals("javac: missing symbol", outcome.compileOutput());
    }

    @Test
    void programCrashWithCorrectStdoutStillFailsAndShowsTheError() {
        var outcome = run(PYTHON3, PistonResult.builder().runCode(1)
                .stdout("42").stderr("ZeroDivisionError").build(), false);
        assertEquals(RUNTIME_ERROR, outcome.status());
        assertEquals("ZeroDivisionError", outcome.errorOutput());
        assertEquals("42", outcome.actualOutput());
        assertFalse(outcome.passed());
    }

    @Test
    void successfulProgramCanWriteToStderr() {
        var outcome = run(JAVA, PistonResult.builder().runCode(0)
                .stdout("42\n").stderr("error: compilation failed").build(), false);
        assertEquals(ACCEPTED, outcome.status());
        assertTrue(outcome.passed());
        assertNull(outcome.compileOutput());
    }

    @Test
    void hiddenOutputsAreUsedForScoringAndNeverIncludedInDiagnostics() {
        var outcome = run(JAVA, PistonResult.builder().compileStagePresent(true)
                .compileCode(0).compileOutput("private").runCode(0).stdout("42").stderr("private").build(), true);
        assertTrue(outcome.passed());
        assertNull(outcome.actualOutput());
        assertNull(outcome.compileOutput());
        assertNull(outcome.errorOutput());
    }

    @Test
    void distinguishTimeoutFromIncorrectAnswerAndBoundTheSizeOfDiagnostics() {
        var timeout = run(JAVA, PistonResult.builder().runSignal("SIGKILL").stderr("e".repeat(9000)).build(), false);
        assertEquals(TIME_LIMIT_EXCEEDED, timeout.status());
        assertEquals("e".repeat(8192) + "\n[truncated]", timeout.errorOutput());
        var wrong = run(PYTHON3, PistonResult.builder().runCode(0).stdout("43").build(), false);
        assertEquals(WRONG_ANSWER, wrong.status());
        assertNull(wrong.errorOutput());
    }
}
