package com.queueless.dto;

import com.queueless.entity.EquipmentStatus;
import jakarta.validation.constraints.*;

public record EquipmentRequest(
        @NotBlank String name,
        @NotBlank String category,
        @Min(1) int quantity,
        @NotNull EquipmentStatus status) {
}
