package com.okli.request_service.dto.document;

import java.time.LocalDate;

public record ReceiptData(
        String receiptNumber,
        LocalDate receiptDate,
        String organizationName,
        String organizationPhone,
        String orderNumber,
        String clientName,
        Long clientCode,
        String clientPhone,
        String equipmentName,
        String serialNumber,
        String malfunction,
        String condition,
        String specialMarks,
        String acceptedBy,
        String handedBy,
        LocalDate expectedCompletionDate,
        String status
) {}
