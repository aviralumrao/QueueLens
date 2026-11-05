package com.queueless.controller;

import com.queueless.dto.BookingRequest;
import com.queueless.dto.BookingResponse;
import com.queueless.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BookingResponse create(@Valid @RequestBody BookingRequest req, Authentication auth) {
        return bookingService.createBooking(req, auth.getName());
    }

    @GetMapping("/my")
    public List<BookingResponse> mine(Authentication auth) {
        return bookingService.myBookings(auth.getName());
    }

    @GetMapping
    public List<BookingResponse> all() { // ADMIN only (see SecurityConfig)
        return bookingService.allBookings();
    }

    @PatchMapping("/{id}/cancel")
    public BookingResponse cancel(@PathVariable UUID id, Authentication auth) {
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        return bookingService.cancel(id, auth.getName(), isAdmin);
    }

    @PatchMapping("/{id}/approve")
    public BookingResponse approve(@PathVariable UUID id) { // ADMIN only
        return bookingService.approve(id);
    }

    @PatchMapping("/{id}/complete")
    public BookingResponse complete(@PathVariable UUID id) { // ADMIN only
        return bookingService.complete(id);
    }
}
