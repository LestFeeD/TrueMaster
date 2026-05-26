package com.okli.request_service.repository;

import com.okli.request_service.entity.ModelOrder;
import com.okli.request_service.entity.compound_key.IdModelOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ModelOrderRepository extends JpaRepository<ModelOrder, IdModelOrder> {
    List<ModelOrder> findByIdModelOrderIdOrderAndModelId(Long orderId, Long modelId);
    void deleteByOrderCounterpartyId(Long orderId);


    List<ModelOrder> findByOrderCounterpartyId(Long orderId);
}
