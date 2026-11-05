package com.queueless.service;

import com.queueless.dto.TimeBlock;
import com.queueless.entity.Booking;
import com.queueless.entity.BookingStatus;
import com.queueless.repository.BookingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/** Builds the day-timeline blocks shown on the equipment pages. */
@Service
public class ScheduleService {

    public static final int START_HOUR = 8;
    public static final int END_HOUR = 20;
    private static final List<BookingStatus> ACTIVE = List.of(BookingStatus.PENDING, BookingStatus.APPROVED);

    private final BookingRepository bookingRepository;

    public ScheduleService(BookingRepository bookingRepository) {
        this.bookingRepository = bookingRepository;
    }

    @Transactional(readOnly = true)
    public Map<UUID, List<TimeBlock>> blocksForDay(LocalDate date, String viewerEmail) {
        LocalDateTime windowStart = date.atTime(START_HOUR, 0);
        LocalDateTime windowEnd = date.atTime(END_HOUR, 0);
        double total = Duration.between(windowStart, windowEnd).toMinutes();

        Map<UUID, List<TimeBlock>> result = new HashMap<>();
        for (Booking b : bookingRepository.findActiveInWindow(ACTIVE, windowStart, windowEnd)) {
            LocalDateTime s = b.getStartTime().isBefore(windowStart) ? windowStart : b.getStartTime();
            LocalDateTime e = b.getEndTime().isAfter(windowEnd) ? windowEnd : b.getEndTime();
            double left = Duration.between(windowStart, s).toMinutes() / total * 100;
            double width = Duration.between(s, e).toMinutes() / total * 100;
            String label = b.getStartTime().toLocalTime() + " to " + b.getEndTime().toLocalTime();
            result.computeIfAbsent(b.getEquipment().getId(), k -> new ArrayList<>())
                    .add(new TimeBlock(round(left), round(width), label,
                            b.getUser().getEmail().equals(viewerEmail),
                            b.getStatus() == BookingStatus.PENDING));
        }
        return result;
    }

    /** Position of the "now" line, or null when the date is not today or now is outside the window. */
    public Double nowPercent(LocalDate date) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime ws = date.atTime(START_HOUR, 0);
        LocalDateTime we = date.atTime(END_HOUR, 0);
        if (!date.equals(now.toLocalDate()) || now.isBefore(ws) || now.isAfter(we)) return null;
        return round(Duration.between(ws, now).toMinutes() / (double) Duration.between(ws, we).toMinutes() * 100);
    }

    private static double round(double v) {
        return Math.round(v * 100) / 100.0;
    }
}
