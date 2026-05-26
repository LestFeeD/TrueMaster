package com.okli.request_service.specification;

import com.okli.request_service.client.UserClient;
import com.okli.request_service.entity.EmployeeOrder;
import com.okli.request_service.entity.ModelOrder;
import com.okli.request_service.entity.OrderCounterparty;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Component
public class OrderSpecification {

    private final UserClient userClient;

    public OrderSpecification(UserClient userClient) {
        this.userClient = userClient;
    }

    public  Specification<OrderCounterparty> orderCounterpartySpecification( List<Long> statusIdList,
                                                                                   List<Long> modelIdList,
                                                                                   String nameClient,
                                                                                   LocalDate dateOrder,
                                                                                   BigDecimal cost,
                                                                                    List<Long> masterIdList,
                                                                                   String numberOrder,
                                                                                    Long counterpartyId
    ) {

        return ((root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            query.distinct(true);

            if (statusIdList != null && !statusIdList.isEmpty()) {
                predicates.add(root.get("statusOrder").get("id").in(statusIdList));
            }

            if (modelIdList != null && !modelIdList.isEmpty()) {
                Join<OrderCounterparty, ModelOrder> modelJoin = root.join("modelOrders", JoinType.LEFT);
                predicates.add(modelJoin.get("model").get("id").in(modelIdList));
            }


            if (nameClient != null && !nameClient.isBlank()) {
                List<Long> clientIds = userClient.getClientIdsByName(nameClient);
                if (!clientIds.isEmpty()) {
                    predicates.add(root.get("counterpartyId").in(clientIds));
                } else {
                    predicates.add(cb.disjunction());
                }
            }
            if (masterIdList != null && !masterIdList.isEmpty()) {
                Join<OrderCounterparty, EmployeeOrder> employeeJoin = root.join("employeeOrders", JoinType.LEFT);
                // ✅ доступ к idEmployee через композитный ключ
                predicates.add(employeeJoin.get("id").get("idEmployee").in(masterIdList));
            }

            if (dateOrder != null) {
                predicates.add(cb.equal(root.get("dateOrder"), dateOrder));
            }

            if (cost != null) {
                predicates.add(cb.equal(root.get("cost"), cost));
            }

            if (numberOrder != null && !numberOrder.isBlank()) {
                predicates.add(cb.like(root.get("numberOrder"), "%" + numberOrder + "%"));
            }

            if (counterpartyId != null) {
                predicates.add(cb.equal(root.get("counterpartyId"), counterpartyId));
            }
            return cb.and(predicates.toArray(new Predicate[0]));

        });

    }
}
