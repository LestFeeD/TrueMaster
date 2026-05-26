package com.okli.user_service.dto.create;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;

import java.time.LocalDate;
import java.util.List;

@Getter
public class TaskCreateDto {

    @NotBlank(message = "Name is required")
    @Size(max = 130, message = "Name must not exceed 130 characters")
    private String name;

    @NotNull(message = "Date is required")
    private LocalDate date;

    @Size(max = 600, message = "Comment must not exceed 600 characters")
    private String comment;

    @NotNull(message = "Status is required")
    private Long statusTaskId;

    @NotNull(message = "Priority is required")
    private Long priorityTaskId;
    private Long orderId;
    private List<Long> employeeIds;
    private Long responsibleEmployeeId;
}
