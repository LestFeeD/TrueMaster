package com.okli.user_service.dto.request;

public record CounterpartyRequestDto(
        Integer page,
        Integer size,
        String sortedField,
        String sortDirection,
        String name,
        String contactNumber,
        String email,
        String nameTypeCounteragent,
        String nameTypeCounterparty
){
    public CounterpartyRequestDto {
        if (page == null || page < 0) page = 0;
        if (size == null || size <= 0) size = 10;

        if (sortedField == null || sortedField.isBlank())
            sortedField = "name";

        if (sortDirection == null || sortDirection.isBlank())
            sortDirection = "asc";

        name = normalize(name);
        email = normalize(email);
        contactNumber = normalize(contactNumber);
        nameTypeCounteragent = normalize(nameTypeCounteragent);
        nameTypeCounterparty = normalize(nameTypeCounterparty);
    }

    private static String normalize(String v) {
        return v == null || v.isBlank() ? null : v.trim();
    }
}
