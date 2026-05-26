package com.okli.request_service.dto.request;

public record WorkTemplateRequestDto(

        Integer page,
        Integer size,
        String sortedField,
        String sortDirection,
        String name,
        Long directionId

) {
    public WorkTemplateRequestDto {
        if (page == null || page < 0) page = 0;
        if (size == null || size <= 0) size = 10;

        if (sortedField == null || sortedField.isBlank())
            sortedField = "name";

        if (sortDirection == null || sortDirection.isBlank())
            sortDirection = "asc";

        name = normalize(name);

    }

    private static String normalize(String v) {
        return v == null || v.isBlank() ? null : v.trim();
    }

}