package com.okli.request_service.dto.request;

public record ModelRequestDto(
        Integer page,
        Integer size,
        String sortedField,
        String sortDirection,
        String modelName
) {
    public ModelRequestDto {
        if(page == null) page = 0;
        if(size == null) size = 10;
        if(sortedField == null) sortedField = "name";
        if(sortDirection == null) sortDirection = "asc";
    }
}