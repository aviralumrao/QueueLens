package com.queueless.controller;

import com.queueless.dto.BookingResponse;
import com.queueless.dto.EquipmentRequest;
import com.queueless.entity.Equipment;
import com.queueless.service.BookingService;
import com.queueless.service.EquipmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/equipment")
public class EquipmentController {

    private final EquipmentService equipmentService;
    private final BookingService bookingService;

    public EquipmentController(EquipmentService equipmentService, BookingService bookingService) {
        this.equipmentService = equipmentService;
        this.bookingService = bookingService;
    }

    @GetMapping
    public List<Equipment> list() {
        return equipmentService.findAll();
    }

    @GetMapping("/{id}")
    public Equipment get(@PathVariable UUID id) {
        return equipmentService.findById(id);
    }

    @GetMapping("/{id}/bookings")
    public List<BookingResponse> upcomingBookings(@PathVariable UUID id) {
        return bookingService.upcomingForEquipment(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Equipment create(@Valid @RequestBody EquipmentRequest req) {
        return equipmentService.create(req);
    }

    @PutMapping("/{id}")
    public Equipment update(@PathVariable UUID id, @Valid @RequestBody EquipmentRequest req) {
        return equipmentService.update(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        equipmentService.delete(id);
    }
}
