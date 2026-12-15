package com.backend.IBNextStep;

import com.infobeans.ibnextstep.common.util.EmailService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(OutputCaptureExtension.class)
class EmailServiceTest {
    private final JavaMailSender smtp = mock(JavaMailSender.class);
    private final EmailService service = new EmailService(smtp);

    EmailServiceTest() {
        ReflectionTestUtils.setField(service,"from","sender@example.test");
        ReflectionTestUtils.setField(service,"login","login@example.test");
        ReflectionTestUtils.setField(service,"key","test-only");
    }

    @Test void otpUsesVerifiedSender() {
        service.sendOtp("student@example.test","123456","login");
        var message = org.mockito.ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(smtp).send(message.capture());
        assertThat(message.getValue().getFrom()).isEqualTo("sender@example.test");
        assertThat(message.getValue().getTo()).containsExactly("student@example.test");
        assertThat(message.getValue().getText()).contains("123456","5 minutes");
    }

    @Test void missingCredentialsStopDelivery() {
        ReflectionTestUtils.setField(service,"key","");
        assertThatThrownBy(() -> service.sendOtp("student@example.test","123456","reset"))
                .isInstanceOf(MailSendException.class);
        verifyNoInteractions(smtp);
    }

    @Test void failedDeliveryNeverLogsContent(CapturedOutput output) {
        doThrow(new MailSendException("sensitive-detail")).when(smtp).send(any(SimpleMailMessage.class));
        service.send("student@example.test","notice","secret-body");
        assertThatThrownBy(() -> service.sendNewAccountCredentials("student@example.test","temporary-secret"))
                .isInstanceOf(MailSendException.class);
        assertThat(output.getAll()).doesNotContain("sensitive-detail","temporary-secret","student@example.test","secret-body");
    }
}
