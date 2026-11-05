package com.queueless.realtime;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

class WebSocketAuthInterceptorTest {

    private final Authentication student = new UsernamePasswordAuthenticationToken(
            "student@example.com", "secret", List.of(new SimpleGrantedAuthority("ROLE_STUDENT")));
    private final Authentication admin = new UsernamePasswordAuthenticationToken(
            "admin@example.com", "secret", List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
    private final AuthenticationManager authenticationManager = authentication -> student;
    private final WebSocketAuthInterceptor interceptor = new WebSocketAuthInterceptor(authenticationManager);
    private final MessageChannel channel = (message, timeout) -> true;

    @Test
    void authenticatesConnectWithBasicCredentials() {
        StompHeaderAccessor accessor = StompHeaderAccessor.create(StompCommand.CONNECT);
        String encodedCredentials = Base64.getEncoder().encodeToString(
                "student@example.com:secret".getBytes(StandardCharsets.UTF_8));
        accessor.addNativeHeader("Authorization", "Basic " + encodedCredentials);
        accessor.setLeaveMutable(true);

        Message<?> result = interceptor.preSend(
                MessageBuilder.createMessage(new byte[0], accessor.getMessageHeaders()), channel);

        assertSame(student, StompHeaderAccessor.wrap(result).getUser());
    }

    @Test
    void allowsStudentsToSubscribeToTheirSchedule() {
        StompHeaderAccessor accessor = subscription(student, "/topic/schedule");

        interceptor.preSend(MessageBuilder.createMessage(new byte[0], accessor.getMessageHeaders()), channel);
    }

    @Test
    void rejectsStudentsFromAdminBookingStream() {
        StompHeaderAccessor accessor = subscription(student, "/topic/admin/bookings");

        assertThrows(AccessDeniedException.class, () ->
                interceptor.preSend(MessageBuilder.createMessage(new byte[0], accessor.getMessageHeaders()), channel));
    }

    @Test
    void allowsAdminsToSubscribeToAdminBookingStream() {
        StompHeaderAccessor accessor = subscription(admin, "/topic/admin/bookings");

        interceptor.preSend(MessageBuilder.createMessage(new byte[0], accessor.getMessageHeaders()), channel);
    }

    private static StompHeaderAccessor subscription(Authentication user, String destination) {
        StompHeaderAccessor accessor = StompHeaderAccessor.create(StompCommand.SUBSCRIBE);
        accessor.setUser(user);
        accessor.setDestination(destination);
        return accessor;
    }
}
