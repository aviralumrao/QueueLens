package com.queueless.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;
import java.util.UUID;

// Note: no userId here. The user always comes from the authenticated session.
public record BookingRequest(
        @NotNull UUID equipmentId,
        @NotNull LocalDateTime startTime,
        @NotNull LocalDateTime endTime) {
}
