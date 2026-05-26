package com.okli.request_service.specification;

import com.okli.request_service.entity.DirectionWork;
import com.okli.request_service.entity.ModelOrder;
import com.okli.request_service.entity.OrderCounterparty;
import com.okli.request_service.entity.WorkTemplate;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class WorkTemplateSpecification {
    public static Specification<WorkTemplate> workTemplateSpecification(String name,
                                                                        Long directionId) {

        return ((root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (name != null && !name.isBlank()) {
                predicates.add(cb.like(root.get("name"), "%" + name + "%"));
            }

            if (directionId != null) {
                Join<WorkTemplate, DirectionWork> directionJoin = root.join("directionWork", JoinType.LEFT);
                predicates.add(cb.equal(directionJoin.get("id"), directionId));
            }

            query.distinct(true);

            return cb.and(predicates.toArray(new Predicate[0]));

        });

    }
}
