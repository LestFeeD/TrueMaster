package com.okli.warehouse_service.specification;

import com.okli.warehouse_service.entity.Supply;
import com.okli.warehouse_service.entity.SupplyEntry;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Component
public class SupplySpecification {


    public static Specification<SupplyEntry> supplySpecification(String invoiceNumber,
                                                                 LocalDate dateSupplies,
                                                                 Long counterpartyId) {

        return (root, query, cb) -> {

            List<Predicate> predicates = new ArrayList<>();

            if (invoiceNumber != null) {
                predicates.add(
                        cb.like(
                                cb.lower(root.get("invoiceNumber")),
                                "%" + invoiceNumber.toLowerCase() + "%"
                        )
                );
            }

            if (dateSupplies != null) {
                predicates.add(
                        cb.equal(
                                root.get("dateSupplies"),
                                dateSupplies
                        )
                );
            }

            if (counterpartyId != null) {
                predicates.add(
                        cb.equal(
                                root.get("counterpartyId"),
                                counterpartyId
                        )
                );
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
