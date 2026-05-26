package com.okli.user_service.dto.request;

public record MasterRequestDto( Integer page,
                                Integer size,
                                String sortedField,
                                String sortDirection,
                                String name,
                                String surname)
{


    public MasterRequestDto {
            if (page == null || page < 0) page = 0;
            if (size == null || size <= 0) size = 10;

            if (sortedField == null || sortedField.isBlank())
                sortedField = "surname";

            if (sortDirection == null || sortDirection.isBlank())
                sortDirection = "asc";

            name = normalize(name);
            surname = normalize(surname);
        }

        private static String normalize(String v) {
            return v == null || v.isBlank() ? null : v.trim();
        }
    }
