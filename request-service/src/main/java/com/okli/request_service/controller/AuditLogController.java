package com.okli.request_service.controller;

import com.okli.request_service.dto.response.AuditLogResponseDto;
import com.okli.request_service.service.AuditLogService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RequestMapping("/order")
@RestController
public class AuditLogController {
    private final AuditLogService auditLogService;

    public AuditLogController(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    @GetMapping("/{orderId}/history")
    public ResponseEntity<List<AuditLogResponseDto>> getOrderHistory(@PathVariable Long orderId) {
        return ResponseEntity.ok(auditLogService.getOrderHistory(orderId));
    }
}
