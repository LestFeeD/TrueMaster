package com.okli.request_service.service;

import com.okli.request_service.client.UserClient;
import com.okli.request_service.dto.client_dto.EmployeeClientDto;
import com.okli.request_service.dto.response.AuditLogResponseDto;
import com.okli.request_service.entity.AuditLog;
import com.okli.request_service.entity.AuditLogChange;
import com.okli.request_service.entity.enums.ActionType;
import com.okli.request_service.repository.AuditLogChangeRepository;
import com.okli.request_service.repository.AuditLogRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final AuditLogChangeRepository changeRepository;
    private final UserClient userClient;

    @Transactional
    public AuditLog log(String entityType, Long entityId, ActionType actionType, Long employeeId) {

        AuditLog log = auditLogRepository.save(
                AuditLog.builder()
                        .entityType(entityType)
                        .entityId(entityId)
                        .actionType(actionType.name())
                        .employeeId(employeeId)
                        .createdAt(LocalDateTime.now())
                        .build()
        );

        return log;
    }

    public List<AuditLogResponseDto> getOrderHistory(Long orderId) {

        List<AuditLog> logs =
                auditLogRepository
                        .findByEntityTypeAndEntityIdOrderByCreatedAtDesc(
                                "ORDER",
                                orderId
                        );

        List<Long> employeeIds = logs.stream()
                .map(AuditLog::getEmployeeId)
                .distinct()
                .toList();

        Map<Long, EmployeeClientDto> workers =
                userClient.getEmployeesByIds(employeeIds);


        return logs.stream()
                .map(log -> {

                    List<AuditLogChange> changes =
                            changeRepository.findByAuditLogId(log.getId());

                    String text = buildText(log, changes);


                    EmployeeClientDto worker =
                            workers.get(log.getEmployeeId());


                    String employeeName = (worker != null) ? worker.name() + " " + worker.surname() : "Unknown";
                    Long employeeId = (worker != null) ? worker.id() : null;

                    return new AuditLogResponseDto(
                            log.getCreatedAt(),
                            employeeId,
                            employeeName,
                            text
                    );
                })
                .toList();
    }
        public String buildText(AuditLog log, List<AuditLogChange> changes) {

            ActionType action = ActionType.valueOf(log.getActionType());

            return switch (action) {

                case ORDER_CREATED ->
                        "Добавил новый заказ";

                case PRODUCT_ADDED ->
                        "Добавил товар";

                case PRODUCT_REMOVED ->
                        "Удалил товар";

                case PAYMENT_ADDED ->
                        "Внес оплату";

                case WORK_ADDED ->
                        "Добавил выполненную работу";

                case PRODUCT_UPDATED, WORK_UPDATED, PAYMENT_UPDATED, ORDER_UPDATED -> {
                    if (changes.isEmpty()) {
                        yield "Обновил данные";
                    }
                    yield changes.stream()
                            .map(c -> "Изменил " + c.getFieldName() + " с " + c.getOldValue() + " на " + c.getNewValue())
                            .collect(Collectors.joining("\n"));
                }

                default ->
                        "Действие";
            };
        }


}
