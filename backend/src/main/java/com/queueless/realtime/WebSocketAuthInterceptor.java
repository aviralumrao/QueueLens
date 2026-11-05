package com.queueless.realtime;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private final AuthenticationManager authenticationManager;

    public WebSocketAuthInterceptor(AuthenticationManager authenticationManager) {
        this.authenticationManager = authenticationManager;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null) {
            return message;
        }

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            accessor.setUser(authenticate(accessor.getFirstNativeHeader("Authorization")));
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            authorizeSubscription(accessor);
        } else if (StompCommand.SEND.equals(accessor.getCommand())) {
            throw new AccessDeniedException("Clients cannot publish websocket messages");
        }
        return message;
    }

    private Authentication authenticate(String authorization) {
        if (authorization == null || !authorization.startsWith("Basic ")) {
            throw new AccessDeniedException("Websocket authentication is required");
        }

        String credentials;
        try {
            credentials = new String(
                    Base64.getDecoder().decode(authorization.substring(6)),
                    StandardCharsets.UTF_8);
        } catch (IllegalArgumentException exception) {
            throw new AccessDeniedException("Invalid websocket credentials");
        }

        int separator = credentials.indexOf(':');
        if (separator <= 0) {
            throw new AccessDeniedException("Invalid websocket credentials");
        }

        return authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(
                credentials.substring(0, separator),
                credentials.substring(separator + 1)));
    }

    private void authorizeSubscription(StompHeaderAccessor accessor) {
        if (!(accessor.getUser() instanceof Authentication authentication)
                || !authentication.isAuthenticated()) {
            throw new AccessDeniedException("Websocket authentication is required");
        }

        String destination = accessor.getDestination();
        if ("/user/queue/bookings".equals(destination) || "/topic/schedule".equals(destination)) {
            return;
        }
        if ("/topic/admin/bookings".equals(destination)
                && authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()))) {
            return;
        }
        throw new AccessDeniedException("Not allowed to subscribe to this destination");
    }
}
