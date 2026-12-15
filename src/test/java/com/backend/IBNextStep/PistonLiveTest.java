package com.backend.IBNextStep;

import com.infobeans.ibnextstep.codingassessment.ProgrammingLanguage;
import com.infobeans.ibnextstep.codingassessment.piston.PistonClient;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;

@EnabledIfSystemProperty(named = "piston.live", matches = "true")
class PistonLiveTest {
    @Test
    void defaultAssessmentLimitsAllowJavaAndPython() {
        var client = new PistonClient();
        ReflectionTestUtils.setField(client, "baseUrl", "http://localhost:2000/api/v2");
        ReflectionTestUtils.setField(client, "compileTimeoutSeconds", 10);
        for (var language : new ProgrammingLanguage[]{ProgrammingLanguage.JAVA, ProgrammingLanguage.PYTHON3}) {
            var source = language == ProgrammingLanguage.JAVA
                    ? "public class Main {public static void main(String[] args){System.out.println(new java.util.Scanner(System.in).nextInt()*2);}}"
                    : "print(int(input())*2)";
            var result = client.execute(language, source, "21\n", 2, 256);
            assertThat(result.getRunCode()).as("%s: %s", language, result).isEqualTo(0);
            assertThat(result.getStdout().trim()).isEqualTo("42");
        }
    }
}
