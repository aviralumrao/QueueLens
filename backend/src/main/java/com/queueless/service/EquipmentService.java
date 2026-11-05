package com.queueless.service;

import com.queueless.dto.EquipmentRequest;
import com.queueless.entity.Equipment;
import com.queueless.exception.ResourceNotFoundException;
import com.queueless.repository.EquipmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.UUID;

@Service
public class EquipmentService {

    private final EquipmentRepository equipmentRepository;

    public EquipmentService(EquipmentRepository equipmentRepository) {
        this.equipmentRepository = equipmentRepository;
    }

    @Transactional(readOnly = true)
    public List<Equipment> findAll() {
        return equipmentRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Equipment findById(UUID id) {
        return equipmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Equipment not found: " + id));
    }

    @Transactional
    public Equipment create(EquipmentRequest req) {
        return equipmentRepository.save(
                new Equipment(req.name(), req.category(), req.quantity(), req.status()));
    }

    @Transactional
    public Equipment update(UUID id, EquipmentRequest req) {
        Equipment e = findById(id);
        e.setName(req.name());
        e.setCategory(req.category());
        e.setQuantity(req.quantity());
        e.setStatus(req.status());
        return equipmentRepository.save(e);
    }

    @Transactional
    public void delete(UUID id) {
        equipmentRepository.delete(findById(id));
        equipmentRepository.flush(); // surface FK errors here, not at commit
    }
}
