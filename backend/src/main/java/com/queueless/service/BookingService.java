package com.queueless.service;

import com.queueless.dto.BookingRequest;
import com.queueless.dto.BookingResponse;
import com.queueless.dto.DashboardStats;
import org.springframework.data.domain.PageRequest;
import com.queueless.entity.*;
import com.queueless.exception.BookingConflictException;
import com.queueless.exception.BusinessRuleException;
import com.queueless.exception.ResourceNotFoundException;
import com.queueless.repository.BookingRepository;
import com.queueless.repository.EquipmentRepository;
import com.queueless.repository.UserRepository;
import com.queueless.realtime.BookingChange;
import com.queueless.realtime.BookingUpdateEvent;
import com.queueless.realtime.ScheduleChange;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
public class BookingService {

    // Only these statuses block a time slot. CANCELLED and COMPLETED free it.
    private static final List<BookingStatus> ACTIVE = List.of(BookingStatus.PENDING, BookingStatus.APPROVED);

    private final BookingRepository bookingRepository;
    private final EquipmentRepository equipmentRepository;
    private final UserRepository userRepository;
    private final ApplicationEventPublisher eventPublisher;

    public BookingService(BookingRepository bookingRepository,
                          EquipmentRepository equipmentRepository,
                          UserRepository userRepository,
                          ApplicationEventPublisher eventPublisher) {
        this.bookingRepository = bookingRepository;
        this.equipmentRepository = equipmentRepository;
        this.userRepository = userRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public BookingResponse createBooking(BookingRequest req, String userEmail) {
        if (!req.startTime().isBefore(req.endTime())) {
            throw new BusinessRuleException("Start time must be before end time");
        }
        if (req.startTime().isBefore(LocalDateTime.now())) {
            throw new BusinessRuleException("Cannot book a time in the past");
        }

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Equipment equipment = equipmentRepository.findByIdForUpdate(req.equipmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Equipment not found: " + req.equipmentId()));

        if (equipment.getStatus() == EquipmentStatus.MAINTENANCE) {
            throw new BusinessRuleException("Equipment is under maintenance");
        }

        List<Booking> overlapping = bookingRepository.findOverlapping(
                equipment.getId(), ACTIVE, req.startTime(), req.endTime());
        if (exceedsCapacity(overlapping, req.startTime(), req.endTime(), equipment.getQuantity())) {
            throw new BookingConflictException("Equipment is already booked for that time slot");
        }

        Booking saved = bookingRepository.save(
                new Booking(user, equipment, req.startTime(), req.endTime()));
        BookingResponse response = BookingResponse.from(saved);
        publishUpdate("CREATED", response, user.getEmail());
        return response;
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> myBookings(String userEmail) {
        return bookingRepository.findByUserEmailOrderByStartTimeDesc(userEmail)
                .stream().map(BookingResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> allBookings() {
        return bookingRepository.findAllByOrderByCreatedAtDesc()
                .stream().map(BookingResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> upcomingForEquipment(UUID equipmentId) {
        return bookingRepository
                .findByEquipmentIdAndStatusInAndEndTimeAfterOrderByStartTime(
                        equipmentId, ACTIVE, LocalDateTime.now())
                .stream().map(BookingResponse::from).toList();
    }

    @Transactional
    public BookingResponse cancel(UUID bookingId, String userEmail, boolean isAdmin) {
        Booking b = find(bookingId);
        if (!isAdmin && !b.getUser().getEmail().equals(userEmail)) {
            throw new AccessDeniedException("You can only cancel your own bookings");
        }
        if (b.getStatus() != BookingStatus.PENDING && b.getStatus() != BookingStatus.APPROVED) {
            throw new BusinessRuleException("Only PENDING or APPROVED bookings can be cancelled");
        }
        b.setStatus(BookingStatus.CANCELLED);
        BookingResponse response = BookingResponse.from(b);
        publishUpdate("CANCELLED", response, b.getUser().getEmail());
        return response;
    }

    @Transactional
    public BookingResponse approve(UUID bookingId) {
        Booking b = find(bookingId);
        if (b.getStatus() != BookingStatus.PENDING) {
            throw new BusinessRuleException("Only PENDING bookings can be approved");
        }
        b.setStatus(BookingStatus.APPROVED);
        BookingResponse response = BookingResponse.from(b);
        publishUpdate("APPROVED", response, b.getUser().getEmail());
        return response;
    }

    @Transactional
    public BookingResponse complete(UUID bookingId) {
        Booking b = find(bookingId);
        if (b.getStatus() != BookingStatus.APPROVED) {
            throw new BusinessRuleException("Only APPROVED bookings can be completed");
        }
        b.setStatus(BookingStatus.COMPLETED);
        BookingResponse response = BookingResponse.from(b);
        publishUpdate("COMPLETED", response, b.getUser().getEmail());
        return response;
    }

    @Transactional(readOnly = true)
    public DashboardStats stats() {
        long pending = bookingRepository.countByStatus(BookingStatus.PENDING);
        long approved = bookingRepository.countByStatus(BookingStatus.APPROVED);
        long completed = bookingRepository.countByStatus(BookingStatus.COMPLETED);
        long cancelled = bookingRepository.countByStatus(BookingStatus.CANCELLED);
        return new DashboardStats(pending + approved + completed + cancelled, pending + approved,
                pending, completed, cancelled,
                bookingRepository.topEquipment(PageRequest.of(0, 5)));
    }

    private Booking find(UUID id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + id));
    }

    /** Checks peak simultaneous use within the requested interval. Ends sort before starts,
     * so bookings that meet exactly at a boundary do not consume capacity together. */
    private static boolean exceedsCapacity(List<Booking> overlapping, LocalDateTime start,
                                           LocalDateTime end, int capacity) {
        record Point(LocalDateTime time, int delta) {}
        List<Point> points = new ArrayList<>();
        for (Booking booking : overlapping) {
            LocalDateTime clippedStart = booking.getStartTime().isBefore(start) ? start : booking.getStartTime();
            LocalDateTime clippedEnd = booking.getEndTime().isAfter(end) ? end : booking.getEndTime();
            points.add(new Point(clippedStart, 1));
            points.add(new Point(clippedEnd, -1));
        }
        points.sort(Comparator.comparing(Point::time).thenComparingInt(Point::delta));
        int concurrent = 0;
        for (Point point : points) {
            concurrent += point.delta();
            if (concurrent >= capacity) return true;
        }
        return false;
    }

    private void publishUpdate(String type, BookingResponse booking, String userEmail) {
        eventPublisher.publishEvent(new BookingUpdateEvent(
                userEmail,
                new BookingChange(type, booking),
                new ScheduleChange(
                        booking.equipmentId(), booking.startTime(), booking.endTime(), booking.status())));
    }
}
