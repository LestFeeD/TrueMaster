package com.okli.warehouse_service.specification;

import com.okli.warehouse_service.entity.Product;
import com.okli.warehouse_service.entity.UnitMeasurement;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class ProductSpecification {

    public static Specification<Product> productSpecification(String name,
                                                              String unitMeasurement) {

        return (root, query, cb) -> {

            List<Predicate> predicates = new ArrayList<>();

            if (name != null) {
                predicates.add(
                        cb.like(
                                cb.lower(root.get("name")),
                                "%" + name.toLowerCase() + "%"
                        )
                );
            }

            if (unitMeasurement != null) {

                Join<Product, UnitMeasurement> postJoin =
                        root.join("post", JoinType.LEFT);

                predicates.add(
                        cb.like(
                                cb.lower(postJoin.get("name")),
                                "%" + unitMeasurement.toLowerCase() + "%"
                        )
                );
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
