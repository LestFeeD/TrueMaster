package com.okli.warehouse_service.service;

import com.okli.warehouse_service.dto.response.UnitMeasurementResponseDto;
import com.okli.warehouse_service.entity.UnitMeasurement;
import com.okli.warehouse_service.mapper.UnitMeasurementMapper;
import com.okli.warehouse_service.repository.UnitMeasurementRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UnitMeasurementService {
    private final UnitMeasurementRepository unitMeasurementRepository;
    private final UnitMeasurementMapper unitMeasurementMapper;

    public UnitMeasurementService(UnitMeasurementRepository unitMeasurementRepository, UnitMeasurementMapper unitMeasurementMapper) {
        this.unitMeasurementRepository = unitMeasurementRepository;
        this.unitMeasurementMapper = unitMeasurementMapper;
    }

    public List<UnitMeasurementResponseDto> getUnit() {
        List<UnitMeasurement> unitMeasurementList = unitMeasurementRepository.findAll();
        return unitMeasurementList.stream()
                .map(unitMeasurementMapper::toUnitMeasurementDto).toList();
    }
}
