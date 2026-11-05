package com.queueless.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record ScheduleResponse(LocalDate date, int startHour, int endHour,
                               Double nowPercent, Map<UUID, List<TimeBlock>> blocks) {
}
