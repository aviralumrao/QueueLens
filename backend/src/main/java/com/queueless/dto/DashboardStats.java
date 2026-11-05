package com.queueless.dto;

import java.util.List;

public record DashboardStats(long total, long active, long pending,
                             long completed, long cancelled, List<EquipmentCount> topEquipment) {
}
