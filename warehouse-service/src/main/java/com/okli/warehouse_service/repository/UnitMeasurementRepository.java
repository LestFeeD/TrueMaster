package com.okli.warehouse_service.repository;

import com.okli.warehouse_service.entity.UnitMeasurement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UnitMeasurementRepository extends JpaRepository<UnitMeasurement, Long> {
}
