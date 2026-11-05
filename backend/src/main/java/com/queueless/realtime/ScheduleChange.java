package com.queueless.realtime;

import com.queueless.entity.BookingStatus;
import java.time.LocalDateTime;
import java.util.UUID;

public record ScheduleChange(
        UUID equipmentId,
        LocalDateTime startTime,
        LocalDateTime endTime,
        BookingStatus status) {}
