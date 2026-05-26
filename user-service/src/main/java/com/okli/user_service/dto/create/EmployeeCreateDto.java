package com.okli.user_service.dto.create;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;

import java.util.List;

@Getter
public class EmployeeCreateDto {

    @NotNull(message = "Name is required")
    private String name;

    @NotNull(message = "Surname is required")
    private String surname;

    @NotNull(message = "Post ID is required")
    private Long postId;

    @Email(message = "Email must be valid")
    private String email;

    @Pattern(regexp = "^\\+7\\d{10}$", message = "Contact number must be a valid Russian number in format +7XXXXXXXXXX")
    private String contactNumber;

    @NotNull(message = "Password is required")
    private String password;

    @Size(max = 600, message = "Comment must not exceed 600 characters")
    private String comment;

    @NotNull(message = "Role ID is required")
    private List<Long> roleId;
}
