package com.okli.request_service.repository;

import com.okli.request_service.entity.OrderCounterparty;
import com.okli.request_service.entity.WorkTemplate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface WorkTemplateRepository extends JpaRepository<WorkTemplate, Long>, JpaSpecificationExecutor<WorkTemplate> {

    @Query(value = """
        SELECT *
        FROM work_template wt
        WHERE wt.id_counterparty = :counterpartyId
          AND wt.id_type_work = :typeId
          AND wt.id_direction_work = :directionId
        LIMIT 1
        """,
            nativeQuery = true)
    Optional<WorkTemplate> findByNameAndDirectionWorkId(
            String name,
            Long idDirectionWork
    );

    boolean existsByNameIgnoreCase(String trim);
}
