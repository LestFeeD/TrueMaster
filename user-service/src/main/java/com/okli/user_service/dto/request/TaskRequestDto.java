package com.okli.user_service.dto.request;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

public record TaskRequestDto(
        Integer page,
        Integer size,
        String sortedField,
        String sortDirection,
        Boolean expired,
        String name,
        LocalDate date,
        String comment,
        List<String> statusNames,
        List<String> priorityNames,
        Long orderId,
        List<Long> employeeIds

) {

    public TaskRequestDto {

        if (page == null || page < 0) page = 0;
        if (size == null || size <= 0) size = 10;

        if (sortedField == null || sortedField.isBlank())
            sortedField = "date";

        if (sortDirection == null || sortDirection.isBlank())
            sortDirection = "asc";

        if (expired == null)
            expired = false;

        name = normalize(name);
        comment = normalize(comment);
        if (statusNames != null) {
            statusNames = statusNames.stream()
                    .filter(s -> s != null && !s.isBlank())
                    .map(String::trim)
                    .collect(Collectors.toList());
            if (statusNames.isEmpty()) statusNames = null;
        }
        if (priorityNames != null) {
            priorityNames = priorityNames.stream()
                    .filter(s -> s != null && !s.isBlank())
                    .map(String::trim)
                    .collect(Collectors.toList());
            if (priorityNames.isEmpty()) priorityNames = null;
        }
    }

    private static String normalize(String v) {
        return (v == null || v.isBlank()) ? null : v.trim();
    }
}