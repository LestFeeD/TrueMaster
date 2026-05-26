package com.okli.request_service.repository;

import com.okli.request_service.entity.AuditLogChange;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AuditLogChangeRepository extends JpaRepository<AuditLogChange, Long> {

    List<AuditLogChange> findByAuditLogId(Long auditLogId);

}
