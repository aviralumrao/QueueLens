package com.queueless;

import com.queueless.dto.BookingRequest;
import com.queueless.entity.*;
import com.queueless.exception.BookingConflictException;
import com.queueless.exception.BusinessRuleException;
import com.queueless.repository.*;
import com.queueless.service.BookingService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import static org.junit.jupiter.api.Assertions.*;

// Needs the PostgreSQL database from application.properties to be running.
@SpringBootTest
@Transactional
class BookingServiceTest {

    @Autowired BookingService bookingService;
    @Autowired UserRepository users;
    @Autowired EquipmentRepository equipmentRepo;

    Equipment scope;
    LocalDateTime day;

    @BeforeEach
    void setUp() {
        users.findByEmail("t@test.com").orElseGet(() ->
                users.save(new User("T", "t@test.com", "x", Role.STUDENT)));
        scope = equipmentRepo.save(new Equipment("Test Scope", "Electronics", 1, EquipmentStatus.AVAILABLE));
        day = LocalDateTime.now().plusDays(1).withHour(0).withMinute(0).withSecond(0).withNano(0);
        bookingService.createBooking(new BookingRequest(scope.getId(), day.withHour(10), day.withHour(12)), "t@test.com");
    }

    @Test
    void overlappingBookingIsRejected() { // 11-1 vs existing 10-12
        assertThrows(BookingConflictException.class, () ->
                bookingService.createBooking(new BookingRequest(scope.getId(), day.withHour(11), day.withHour(13)), "t@test.com"));
    }

    @Test
    void backToBackBookingIsAllowed() { // 12-1 vs existing 10-12
        assertDoesNotThrow(() ->
                bookingService.createBooking(new BookingRequest(scope.getId(), day.withHour(12), day.withHour(13)), "t@test.com"));
    }

    @Test
    void startAfterEndIsRejected() {
        assertThrows(BusinessRuleException.class, () ->
                bookingService.createBooking(new BookingRequest(scope.getId(), day.withHour(15), day.withHour(14)), "t@test.com"));
    }

    @Test
    void pastBookingIsRejected() {
        assertThrows(BusinessRuleException.class, () ->
                bookingService.createBooking(new BookingRequest(scope.getId(), day.minusDays(5), day.minusDays(5).plusHours(1)), "t@test.com"));
    }
}
