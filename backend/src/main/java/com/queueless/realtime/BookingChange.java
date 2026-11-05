package com.queueless.realtime;

import com.queueless.dto.BookingResponse;

public record BookingChange(String type, BookingResponse booking) {}
