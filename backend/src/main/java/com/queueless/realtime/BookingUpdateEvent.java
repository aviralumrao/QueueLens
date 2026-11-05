package com.queueless.realtime;

public record BookingUpdateEvent(
        String userEmail,
        BookingChange bookingChange,
        ScheduleChange scheduleChange) {}
