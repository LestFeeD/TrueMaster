package com.okli.user_service.specification;

import com.okli.user_service.dto.response.PriorityTaskResponseDto;
import com.okli.user_service.dto.response.StatusTaskResponse;
import com.okli.user_service.entity.*;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Component
public class TaskSpecification {
    public static Specification<Task> taskSpecification(
            Boolean expired,
            String name,
            LocalDate date,
            String comment,
            List<String> statusNames,
            List<String> priorityNames,
            Long orderId,
            List<Long> employeeIds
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


            if (date != null) {
                predicates.add(
                        cb.equal(root.get("date"), date)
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


            if (statusNames != null && !statusNames.isEmpty()) {
                Join<Task, StatusTask> statusJoin = root.join("statusTask", JoinType.LEFT);
                predicates.add(cb.lower(statusJoin.get("name")).in(
                        statusNames.stream().map(String::toLowerCase).collect(Collectors.toList())
                ));
            }

            if (priorityNames != null && !priorityNames.isEmpty()) {
                Join<Task, PriorityTask> priorityJoin = root.join("priorityTask", JoinType.LEFT);
                predicates.add(cb.lower(priorityJoin.get("name")).in(
                        priorityNames.stream().map(String::toLowerCase).collect(Collectors.toList())
                ));
            }

            if (orderId != null) {
                predicates.add(
                        cb.equal(root.get("orderId"), orderId)
                );
            }


            if (expired != null && expired) {
                predicates.add(
                        cb.lessThan(
                                root.get("date"),
                                LocalDate.now()
                        )
                );
            }


            if (employeeIds != null && !employeeIds.isEmpty()) {
                Join<Task, Employee> employeesJoin = root.join("employees");
                predicates.add(employeesJoin.get("id").in(employeeIds));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
