package com.okli.warehouse_service.repository;

import com.okli.warehouse_service.entity.Supply;
import com.okli.warehouse_service.entity.SupplyEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

@Repository
public interface SupplyEntryRepository extends JpaRepository<SupplyEntry, Long>, JpaSpecificationExecutor<SupplyEntry> {
    boolean existsByInvoiceNumber(String invoiceNumber);

}
