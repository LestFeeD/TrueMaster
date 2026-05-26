package com.okli.user_service.specification;

import com.okli.user_service.entity.Counterparty;
import com.okli.user_service.entity.Employee;
import com.okli.user_service.entity.Post;
import com.okli.user_service.entity.TypeCounteragent;
import com.okli.user_service.entity.enums.TypeCounterparty;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class CounterpartySpecification {

    public static Specification<Counterparty> counterpartySpecification(
            String name,
            String contactNumber,
            String email,
            String nameTypeCounterparty,
            String nameTypeCounteragent
    ) {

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

            if (contactNumber != null) {
                predicates.add(
                        cb.like(
                                root.get("contactNumber"),
                                "%" + contactNumber + "%"
                        )
                );
            }

            if (email != null) {
                predicates.add(
                        cb.like(
                                cb.lower(root.get("email")),
                                "%" + email.toLowerCase() + "%"
                        )
                );
            }

            if (nameTypeCounteragent != null) {

                Join<Counterparty, TypeCounteragent> postJoin =
                        root.join("post", JoinType.LEFT);

                predicates.add(
                        cb.like(
                                cb.lower(postJoin.get("name")),
                                "%" + nameTypeCounteragent.toLowerCase() + "%"
                        )
                );
            }

            if (nameTypeCounterparty != null) {
                try {
                    TypeCounterparty type =
                            TypeCounterparty.valueOf(nameTypeCounterparty.toUpperCase());

                    predicates.add(cb.equal(root.get("typeCounterparty"), type));
                } catch (IllegalArgumentException ignored) {
                }
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    public static Specification<Counterparty> supplierSpecification(String name) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            predicates.add(cb.equal(root.get("typeCounteragent").get("id"), 2L));

            if (name != null && !name.isBlank()) {
                predicates.add(
                        cb.like(
                                cb.lower(root.get("name")),
                                "%" + name.toLowerCase() + "%"
                        )
                );
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
}
}

