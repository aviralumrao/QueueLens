package com.queueless.controller;

import com.queueless.dto.ScheduleResponse;
import com.queueless.service.ScheduleService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/schedule")
public class ScheduleController {

    private final ScheduleService scheduleService;

    public ScheduleController(ScheduleService scheduleService) {
        this.scheduleService = scheduleService;
    }

    /** Booked blocks for every equipment item on one day, shaped for a timeline UI. */
    @GetMapping
    public ScheduleResponse day(@RequestParam(required = false)
                                @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                Authentication auth) {
        LocalDate day = date != null ? date : LocalDate.now();
        return new ScheduleResponse(day, ScheduleService.START_HOUR, ScheduleService.END_HOUR,
                scheduleService.nowPercent(day), scheduleService.blocksForDay(day, auth.getName()));
    }
}
