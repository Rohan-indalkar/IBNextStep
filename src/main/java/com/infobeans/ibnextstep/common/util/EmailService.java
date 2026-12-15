package com.infobeans.ibnextstep.common.util;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {
    private final JavaMailSender mailSender;

    @Value("${app.mail.from:}")
    private String from;

    @Value("${spring.mail.username:}")
    private String login;

    @Value("${spring.mail.password:}")
    private String key;

    private void deliver(String to, String subject, String body) {
        if (from.isBlank() || login.isBlank() || key.isBlank()) {
            throw new MailSendException("Missing Brevo SMTP configuration");
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        mailSender.send(message);
    }

    @Async
    public void send(String to, String subject, String body) {
        try {
            deliver(to, subject, body);
        } catch (MailException ex) {
            log.warn("Notification delivery failed ({})", ex.getClass().getSimpleName());
        }
    }

    public void sendOtp(String to, String otp, String purpose) {
        deliver(to, "Your IBNextStep verification code",
                "Your code for " + purpose + " is " + otp + ". It expires in "
                        + OtpGenerator.OTP_VALIDITY_MINUTES + " minutes.\n\n"
                        + "If you did not request this code, please ignore this email.");
    }

    public void sendNewAccountCredentials(String to, String tempPassword) {
        deliver(to, "Your IBNextStep sign-in details",
                "Sign in with " + to + " and the temporary password below.\n\n"
                        + tempPassword + "\n\nChange your password when you sign in.");
    }
}
