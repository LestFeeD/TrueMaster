package com.okli.user_service.specification;

import com.okli.user_service.entity.Employee;
import com.okli.user_service.entity.Post;
import com.okli.user_service.entity.Role;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;


import java.util.ArrayList;
import java.util.List;

@Component
public class EmployeeSpecification {
    public static Specification<Employee> employeeSpecification(String name,
                                                                             String surname,
                                                                             String contactNumber,
                                                                             String postName,
                                                                             String comment,
                                                                List<String> roleNames ) {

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

            if (surname != null) {
                predicates.add(
                        cb.like(
                                cb.lower(root.get("surname")),
                                "%" + surname.toLowerCase() + "%"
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

            if (comment != null) {
                predicates.add(
                        cb.like(
                                cb.lower(root.get("comment")),
                                "%" + comment.toLowerCase() + "%"
                        )
                );
            }

            if (postName != null) {

                Join<Employee, Post> postJoin =
                        root.join("post", JoinType.LEFT);

                predicates.add(
                        cb.like(
                                cb.lower(postJoin.get("name")),
                                "%" + postName.toLowerCase() + "%"
                        )
                );
            }

            if (roleNames != null && !roleNames.isEmpty()) {

                Join<Employee, Role> roleJoin = root.join("roles", JoinType.LEFT);

                predicates.add(
                        cb.lower(roleJoin.get("name")).in(
                                roleNames.stream()
                                        .map(String::toLowerCase)
                                        .toList()
                        )
                );

                query.distinct(true);
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };


    }

    public static Specification<Employee> employeeMasterSpecification(String name,
                                                                      String surname) {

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

            if (surname != null) {
                predicates.add(
                        cb.like(
                                cb.lower(root.get("surname")),
                                "%" + surname.toLowerCase() + "%"
                        )
                );
            }

            // join с Post
            Join<Employee, Role> roleJoin = root.join("roles");
            predicates.add(cb.equal((roleJoin.get("name")), "Мастер"));



            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
