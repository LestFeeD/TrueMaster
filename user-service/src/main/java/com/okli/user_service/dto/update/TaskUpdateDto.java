package com.okli.user_service.dto.update;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;

import java.time.LocalDate;
import java.util.List;

@Getter
public class TaskUpdateDto {

    @Size(max = 130, message = "Name must not exceed 130 characters")
    private String name;
    private LocalDate date;
    @Size(max = 600, message = "Comment must not exceed 600 characters")
    private String comment;
    private Long statusTaskId;
    private Long priorityTaskId;
    private Long responsibleEmployeeId;
    private List<Long> employeeIds;
}
