package com.okli.request_service.aspect;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.okli.request_service.dto.create.CreateOrderFullDto;
import com.okli.request_service.dto.create.ProductMaterialCreateDto;
import com.okli.request_service.dto.update.ProductMaterialUpdateDto;
import com.okli.request_service.dto.update.UpdateOrderDto;
import com.okli.request_service.dto.update.WorkUpdateDto;
import com.okli.request_service.entity.*;
import com.okli.request_service.entity.enums.ActionType;
import com.okli.request_service.entity.enums.DiscountType;
import com.okli.request_service.repository.*;
import com.okli.request_service.security.JwtUserDetails;
import com.okli.request_service.service.AuditLogService;
import lombok.RequiredArgsConstructor;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.AfterReturning;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.stream.Collectors;

@Aspect
@Component
@RequiredArgsConstructor
public class AuditLogAspect {

    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;
    private final AuditLogChangeRepository changeRepository;
    private final ProductMaterialRepository productMaterialRepository;
    private final WorkRepository workRepository;
    private final OrderCounterpartyRepository orderRepository;
    private final TypeOrderRepository typeOrderRepository;
    private final StatusOrderRepository statusOrderRepository;

    private static final Map<String, String> FIELD_NAMES = Map.of(
            "reasonOrder", "причину",
            "counterpartyId", "контрагента",
            "orderDescription", "описание",
            "note", "примечание",
            "idProduct", "товар",
            "discount", "скидку",
            "price", "цена",
            "discountType", "тип скидки",
            "productCondition", "состояние изделия"
    );


    @Around("@annotation(auditLogAnnotation)")
    public Object audit(ProceedingJoinPoint joinPoint, AuditLog auditLogAnnotation) throws Throwable {
        Long employeeId = getCurrentEmployeeId();
        Long entityId = null;
        Object result;

        String action = auditLogAnnotation.action();
        boolean isCreate = "ORDER_CREATED".equals(action);
        boolean isUpdate = action.endsWith("UPDATED");
        boolean isDelete = action.endsWith("REMOVED");

        Object oldEntity = null;

        // ✅ 1. СНИМОК ДО (deep copy)
        if (isUpdate) {
            Object entity = loadOldEntity(joinPoint, joinPoint.getArgs(), auditLogAnnotation);
            if (entity != null) {
                oldEntity = objectMapper.readValue(
                        objectMapper.writeValueAsString(entity),
                        entity.getClass()
                );
            }
        }

        // 🔄 выполняем метод
        result = joinPoint.proceed();

        // ✅ 2. определяем entityId
        if (isCreate && auditLogAnnotation.entity().equals("ORDER")) {
            if (result instanceof OrderCounterparty order) {
                entityId = order.getId();
            } else if (result instanceof Long id) {
                entityId = id;
            }
        } else {
            entityId = extractOrderId(joinPoint.getArgs(), auditLogAnnotation, isDelete);
        }

        if (entityId == null) {
            return result;
        }

        // 📝 логируем действие
        com.okli.request_service.entity.AuditLog savedLog = auditLogService.log(
                auditLogAnnotation.entity(),
                entityId,
                ActionType.valueOf(action),
                employeeId
        );

        // ✅ 3. СНИМОК ПОСЛЕ
        if (isUpdate && oldEntity != null) {
            Object newEntity = loadOldEntity(joinPoint, joinPoint.getArgs(), auditLogAnnotation);

            if (newEntity != null) {
                List<AuditLogChange> changes = compareChanges(savedLog, oldEntity, newEntity);

                if (!changes.isEmpty()) {
                    changeRepository.saveAll(changes);
                }
            }
        }

        return result;
    }
    private List<AuditLogChange> compareChanges(com.okli.request_service.entity.AuditLog savedLog, Object oldEntity, Object newEntity) {
        List<AuditLogChange> changes = new ArrayList<>();
        if (oldEntity == null || newEntity == null) return changes;


        Map<String, Object> oldMap = objectMapper.convertValue(oldEntity, new TypeReference<>() {});
        Map<String, Object> newMap = objectMapper.convertValue(newEntity, new TypeReference<>() {});

        for (String key : newMap.keySet()) {
            Object oldVal = normalizeValue(oldMap.get(key));
            Object newVal = normalizeValue(newMap.get(key));

            if (oldVal instanceof Map || newVal instanceof Map) {
                continue;
            }

            if (!Objects.equals(oldVal, newVal)) {

                String readableField = FIELD_NAMES.getOrDefault(key, key);

                String oldValStr = formatValue(key, oldVal);
                String newValStr = formatValue(key, newVal);

                changes.add(AuditLogChange.builder()
                        .auditLogId(savedLog.getId())
                        .fieldName(readableField) // ✅ ЧИТАЕМОЕ НАЗВАНИЕ
                        .oldValue(oldValStr)      // ✅ ФОРМАТИРОВАННОЕ ЗНАЧЕНИЕ
                        .newValue(newValStr)      // ✅ ФОРМАТИРОВАННОЕ ЗНАЧЕНИЕ
                        .build());
            }
        }
        return changes;
    }

    private Long extractOrderId(Object[] args, AuditLog auditLogAnnotation, boolean isDelete) {
        if (args.length > 0 && args[0] instanceof Long) {
            String action = auditLogAnnotation.action();
            if (action.startsWith("PRODUCT_") || action.startsWith("WORK_")) {
                return findOrderIdByChildId((Long) args[0], action);
            }
            return (Long) args[0];
        }
        if (isDelete && args.length > 0 && args[0] instanceof Long) {
            return findOrderIdByChildId((Long) args[0], auditLogAnnotation.action());
        }
        return null;
    }

    private Long findOrderIdByChildId(Long childId, String action) {
        if (action.startsWith("PRODUCT_")) {
            return productMaterialRepository.findById(childId)
                    .map(pm -> pm.getOrderCounterparty().getId())
                    .orElse(null);
        } else if (action.startsWith("WORK_")) {
            return workRepository.findById(childId)
                    .map(Work::getOrderCounterparty)
                    .map(OrderCounterparty::getId)
                    .orElse(null);
        }
        return null;
    }

    private Object loadOldEntity(ProceedingJoinPoint joinPoint, Object[] args, AuditLog auditLogAnnotation) {
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        String methodName = signature.getMethod().getName();

        if ("updateOrder".equals(methodName) && args.length > 0 && args[0] instanceof Long) {
            return orderRepository.findById((Long) args[0]).orElse(null);
        }
        if ("updateProductMaterial".equals(methodName) && args.length > 0 && args[0] instanceof Long) {
            return productMaterialRepository.findById((Long) args[0]).orElse(null);
        }
        if ("updateWork".equals(methodName) && args.length > 0 && args[0] instanceof Long) {
            return workRepository.findById((Long) args[0]).orElse(null);
        }
        return null;
    }

    private Long getCurrentEmployeeId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth.getPrincipal() == null) {
            throw new RuntimeException("No authenticated user");
        }
        if (auth.getPrincipal() instanceof JwtUserDetails) {
            return ((JwtUserDetails) auth.getPrincipal()).getId();
        }
        throw new RuntimeException("Cannot extract employee ID from authentication");
    }

    private Object extractDto(Object[] args) {
        for (Object arg : args) {
            if (arg instanceof UpdateOrderDto) return arg;
            if (arg instanceof ProductMaterialUpdateDto) return arg;
            if (arg instanceof WorkUpdateDto) return arg;
        }
        return null;
    }


    // ================== Сравнение для заказа ==================
    private List<AuditLogChange> compareOrderChanges(OrderCounterparty oldOrder, UpdateOrderDto dto, com.okli.request_service.entity.AuditLog savedLog) {
        List<AuditLogChange> changes = new ArrayList<>();

        if (dto.dateOrder() != null && !oldOrder.getDateOrder().equals(dto.dateOrder())) {
            changes.add(change(savedLog, "дата заказа", oldOrder.getDateOrder(), dto.dateOrder()));
        }
        if (dto.orderDescription() != null && !Objects.equals(oldOrder.getOrderDescription(), dto.orderDescription())) {
            changes.add(change(savedLog, "описание заказа", oldOrder.getOrderDescription(), dto.orderDescription()));
        }
        if (dto.reasonOrder() != null && !Objects.equals(oldOrder.getReasonOrder(), dto.reasonOrder())) {
            changes.add(change(savedLog, "причина заказа", oldOrder.getReasonOrder(), dto.reasonOrder()));
        }
        if (dto.productCondition() != null && !Objects.equals(oldOrder.getProductCondition(), dto.productCondition())) {
            changes.add(change(savedLog, "состояние изделия", oldOrder.getProductCondition(), dto.productCondition()));
        }
        if (dto.note() != null && !Objects.equals(oldOrder.getNote(), dto.note())) {
            changes.add(change(savedLog, "примечание", oldOrder.getNote(), dto.note()));
        }
        if (dto.counterpartyId() != null && !oldOrder.getCounterpartyId().equals(dto.counterpartyId())) {
            changes.add(change(savedLog, "контрагент", oldOrder.getCounterpartyId(), dto.counterpartyId()));
        }
        if (dto.idTypeOrder() != null) {
            Long oldTypeId = oldOrder.getTypeOrder() != null ? oldOrder.getTypeOrder().getId() : null;
            if (!Objects.equals(oldTypeId, dto.idTypeOrder())) {
                changes.add(change(savedLog, "тип заказа", oldTypeId, dto.idTypeOrder()));
            }
        }
        if (dto.idStatus() != null) {
            Long oldStatusId = oldOrder.getStatusOrder() != null ? oldOrder.getStatusOrder().getId() : null;
            if (!Objects.equals(oldStatusId, dto.idStatus())) {
                changes.add(change(savedLog, "статус заказа", oldStatusId, dto.idStatus()));
            }
        }
        if (dto.idsMarks() != null) {
            Set<Long> oldMarks = oldOrder.getMarkOrders().stream().map(m -> m.getMark().getId()).collect(Collectors.toSet());
            Set<Long> newMarks = new HashSet<>(dto.idsMarks());
            if (!oldMarks.equals(newMarks)) {
                changes.add(change(savedLog, "отметки", oldMarks.toString(), newMarks.toString()));
            }
        }
        if (dto.idsModel() != null) {
            Set<Long> oldModels = oldOrder.getModelOrders().stream().map(m -> m.getModel().getId()).collect(Collectors.toSet());
            Set<Long> newModels = new HashSet<>(dto.idsModel());
            if (!oldModels.equals(newModels)) {
                changes.add(change(savedLog, "модели", oldModels.toString(), newModels.toString()));
            }
        }
        return changes;
    }
    // ================== Сравнение для товара (ProductMaterial) ==================
    private List<AuditLogChange> compareProductMaterialChanges(ProductMaterial oldPm, ProductMaterialUpdateDto dto, com.okli.request_service.entity.AuditLog savedLog) {
        List<AuditLogChange> changes = new ArrayList<>();

        if (oldPm.getQuantity() != dto.quantity()) {
            changes.add(change(savedLog, "количество", oldPm.getQuantity(), dto.quantity()));
        }
        if (!oldPm.getDiscount().equals(dto.discount())) {
            changes.add(change(savedLog, "скидка", oldPm.getDiscount(), dto.discount()));
        }
        if (oldPm.getDiscountType() != dto.type()) {
            changes.add(change(savedLog, "тип скидки", oldPm.getDiscountType(), dto.type()));
        }
        if (!oldPm.getIdProduct().equals(dto.productId())) {
            changes.add(change(savedLog, "товар", oldPm.getIdProduct(), dto.productId()));
        }
        return changes;
    }

    // ================== Сравнение для работы ==================
    private List<AuditLogChange> compareWorkChanges(Work oldWork, WorkUpdateDto dto, com.okli.request_service.entity.AuditLog savedLog) {
        List<AuditLogChange> changes = new ArrayList<>();

        Long oldTemplateId = oldWork.getWorkTemplate() != null ? oldWork.getWorkTemplate().getId() : null;
        if (!Objects.equals(oldTemplateId, dto.workTemplateId())) {
            changes.add(change(savedLog, "шаблон работы", oldTemplateId, dto.workTemplateId()));
        }
        if (!oldWork.getPrice().equals(dto.price())) {
            changes.add(change(savedLog, "цена работы", oldWork.getPrice(), dto.price()));
        }
        if (oldWork.getQuantity() != dto.quantity()) {
            changes.add(change(savedLog, "количество", oldWork.getQuantity(), dto.quantity()));
        }
        if (!oldWork.getDiscount().equals(dto.discount())) {
            changes.add(change(savedLog, "скидка", oldWork.getDiscount(), dto.discount()));
        }

        DiscountType newDiscountType = dto.discountType() != null ? DiscountType.valueOf(dto.discountType()) : null;
        if (oldWork.getDiscountType() != newDiscountType) {
            changes.add(change(savedLog, "тип скидки", oldWork.getDiscountType(), newDiscountType));
        }
        if (!Objects.equals(oldWork.getComment(), dto.comment())) {
            changes.add(change(savedLog, "комментарий", oldWork.getComment(), dto.comment()));
        }
        if (!Objects.equals(oldWork.getMasterId(), dto.workerId())) {
            changes.add(change(savedLog, "мастер", oldWork.getMasterId(), dto.workerId()));
        }
        return changes;
    }

    // Утилитарный метод для создания объекта изменения
    private AuditLogChange change(com.okli.request_service.entity.AuditLog log, String fieldName, Object oldVal, Object newVal) {
        return AuditLogChange.builder()
                .auditLogId(log.getId())
                .fieldName(fieldName)
                .oldValue(oldVal != null ? oldVal.toString() : null)
                .newValue(newVal != null ? newVal.toString() : null)
                .build();
    }

    private Object normalizeValue(Object val) {
        if (val == null) return null;

        // если это Hibernate proxy или entity — берём id
        try {
            var idField = val.getClass().getDeclaredField("id");
            idField.setAccessible(true);
            return idField.get(val);
        } catch (Exception ignored) {}

        return val;
    }

    private String formatValue(String field, Object value) {
        if (value == null) return "—";

        switch (field) {
            case "discount":
                return value + "%";

            case "price":
                return value + " ₽";

            case "discountType":
                return switch (value.toString()) {
                    case "PERCENT" -> "Процент";
                    case "FIXED" -> "Фиксированная";
                    default -> value.toString();
                };

            default:
                return value.toString();
        }
    }
}