package com.okli.user_service.dto.update;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;

import java.util.List;

@Getter
public class EmployeeUpdateDto {

    private String name;
    private String surname;
    private Long postId;

    @Email(message = "Email must be valid")
    private String email;

    @Pattern(regexp = "^\\+7\\d{10}$", message = "Contact number must be a valid Russian number in format +7XXXXXXXXXX")
    private String contactNumber;
    private String password;

    @Size(max = 600, message = "Comment must not exceed 600 characters")
    private String comment;

    private List<Long> roleId;
}
