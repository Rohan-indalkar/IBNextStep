package com.backend.IBNextStep;

import com.infobeans.ibnextstep.config.DataSeeder;
import com.infobeans.ibnextstep.user.Role;
import com.infobeans.ibnextstep.user.User;
import com.infobeans.ibnextstep.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

class DataSeederTest {
    private final UserRepository users = mock(UserRepository.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private final ApplicationContextRunner context = new ApplicationContextRunner()
            .withBean(UserRepository.class, () -> users)
            .withBean(PasswordEncoder.class, () -> encoder)
            .withUserConfiguration(DataSeeder.class)
            .withPropertyValues("BOOTSTRAP_ADMIN_EMAIL=test@example.test",
                    "BOOTSTRAP_ADMIN_PASSWORD=example-only-password");

    @Test void seedsFromSpringProperties() {
        when(encoder.encode("example-only-password")).thenReturn("encoded");
        context.run(ctx -> {
            ctx.getBean(DataSeeder.class).run();
            var admin = ArgumentCaptor.forClass(User.class);
            verify(users).save(admin.capture());
            assertThat(admin.getValue().getEmail()).isEqualTo("test@example.test");
            assertThat(admin.getValue().getPassword()).isEqualTo("encoded");
            assertThat(admin.getValue().getRole()).isEqualTo(Role.ADMIN);
            assertThat(admin.getValue().isMustChangePassword()).isTrue();
        });
    }

    @Test void existingAccountsAreUnchanged() {
        when(users.count()).thenReturn(1L);
        context.run(ctx -> ctx.getBean(DataSeeder.class).run());
        verify(users, never()).save(any(User.class));
        verifyNoInteractions(encoder);
    }

    @Test void missingSettingsAreOptional() {
        context.withPropertyValues("BOOTSTRAP_ADMIN_EMAIL=", "BOOTSTRAP_ADMIN_PASSWORD=")
                .run(ctx -> ctx.getBean(DataSeeder.class).run());
        verify(users, never()).save(any(User.class));
    }
}
