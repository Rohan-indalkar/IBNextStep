package com.infobeans.ibnextstep.config;


import lombok.RequiredArgsConstructor;
import com.infobeans.ibnextstep.security.JwtUtil;
import org.springframework.messaging.*;
import org.springframework.messaging.support.*;
import org.springframework.messaging.simp.stomp.*;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

import com.infobeans.ibnextstep.notification.JwtHandshakeInterceptor;
import com.infobeans.ibnextstep.notification.UserHandshakeHandler;

/**
 * Enables STOMP-over-WebSocket (with SockJS fallback) for real-time
 * notification delivery.
 *
 * Flow:
 *  - Client connects to /ws?token=<jwt>
 *  - JwtHandshakeInterceptor validates the token and stores the user's
 *    email in the handshake attributes
 *  - UserHandshakeHandler turns that email into the session's Principal
 *  - NotificationService then pushes to a specific user via
 *    messagingTemplate.convertAndSendToUser(email, "/queue/notifications", payload)
 *  - Spring routes that to the subscriber listening on
 *    /user/queue/notifications on the client that authenticated as that email
 */
@Configuration
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
    @org.springframework.beans.factory.annotation.Value("${APP_ALLOWED_ORIGINS:http://localhost:5173,http://localhost:8088,http://127.0.0.1:5173,http://127.0.0.1:8088}")
    private String[] allowedOrigins;


    private final JwtUtil jwt;
    @Override
    public void configureClientInboundChannel(org.springframework.messaging.simp.config.ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override public Message<?> preSend(Message<?> message, MessageChannel channel) {
                var headers = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (headers == null) return null;
                var command = headers.getCommand();
                if (command == StompCommand.CONNECT || command == StompCommand.STOMP) {
                    if (headers.getUser() == null) {
                        String auth = headers.getFirstNativeHeader("Authorization");
                        if (auth == null || !auth.startsWith("Bearer ")) throw new IllegalArgumentException("Authentication required");
                        String email = jwt.extractSubject(auth.substring(7));
                        if (email == null || email.isBlank()) throw new IllegalArgumentException("Authentication required");
                        headers.setUser(() -> email);
                    }
                } else if (command == StompCommand.SUBSCRIBE) {
                    if (headers.getUser() == null || !"/user/queue/notifications".equals(headers.getDestination()))
                        throw new IllegalArgumentException("Invalid subscription");
                } else if (command != null && command != StompCommand.DISCONNECT && command != StompCommand.UNSUBSCRIBE) {
                    throw new IllegalArgumentException("Read-only channel");
                }
                return message;
            }
        });
    }

    private final JwtHandshakeInterceptor jwtHandshakeInterceptor;

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        // In-memory broker is enough for a single-instance deployment.
        // Swap enableSimpleBroker for enableStompBrokerRelay(...) if you
        // move to RabbitMQ/ActiveMQ behind multiple app instances later.
        registry.enableSimpleBroker("/topic", "/queue");
        registry.setApplicationDestinationPrefixes("/app");
        registry.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws/live").setAllowedOrigins(allowedOrigins);
        registry.addEndpoint("/ws")
                .setHandshakeHandler(new UserHandshakeHandler())
                .addInterceptors(jwtHandshakeInterceptor)
                .setAllowedOrigins(allowedOrigins)
                .withSockJS();
    }
}