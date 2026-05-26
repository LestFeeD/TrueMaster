package com.okli.request_service.specification;

import com.okli.request_service.entity.Model;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;
import jakarta.persistence.criteria.Predicate;

import java.util.ArrayList;
import java.util.List;

@Component
public class ModelSpecification {
    public static Specification<Model> modelSpecification(String modelName) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (modelName != null && !modelName.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("modelName")), "%" + modelName.toLowerCase() + "%"));
            }

            query.distinct(true);

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
