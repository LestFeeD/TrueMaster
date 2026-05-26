package com.okli.user_service.dto.create;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record PassportCreateDto(

        @Pattern(regexp = "\\d{1,4}", message = "Series must contain up to 4 digits")
        String series,

        @Pattern(regexp = "\\d{1,6}", message = "Number must contain up to 6 digits")
        String number,
        LocalDate dateIssue,

        @Pattern(regexp = "\\d{1,6}", message = "Unit code must contain up to 6 digits")
        String unitCode,

        @Size(max = 600, message = "Issued whom must not exceed 600 characters")
        String issuedWhom,
        LocalDate dateBirth,
        String placeBirth,

        List<AddressCreateDto> addressCreateDto
) {

    @AssertTrue(message = "Date of birth must be before date of issue")
    public boolean isBirthDateBeforeIssueDate() {
        if (dateBirth == null || dateIssue == null) {
            return true;
        }
        return dateBirth.isBefore(dateIssue);
    }
}
