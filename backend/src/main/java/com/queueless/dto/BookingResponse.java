package com.queueless.dto;

import com.queueless.entity.Booking;
import com.queueless.entity.BookingStatus;
import java.time.LocalDateTime;
import java.util.UUID;

public record BookingResponse(
        UUID id,
        UUID equipmentId,
        String equipmentName,
        String userName,
        LocalDateTime startTime,
        LocalDateTime endTime,
        BookingStatus status,
        LocalDateTime createdAt) {

    public static BookingResponse from(Booking b) {
        return new BookingResponse(
                b.getId(),
                b.getEquipment().getId(),
                b.getEquipment().getName(),
                b.getUser().getName(),
                b.getStartTime(),
                b.getEndTime(),
                b.getStatus(),
                b.getCreatedAt());
    }
}
