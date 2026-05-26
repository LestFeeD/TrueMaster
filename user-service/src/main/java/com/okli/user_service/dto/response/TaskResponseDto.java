package com.okli.user_service.dto.response;

import java.time.LocalDate;
import java.util.List;

public record TaskResponseDto(
        Long id,
        String expiredDate,
        String name,
        LocalDate date,
        String comment,
        StatusTaskResponse statusTaskResponse,
        PriorityTaskResponseDto priorityTaskResponseDto,
        OrderClientDto orderClientDto,
        ResponsibleEmployeeResponseDto responsibleEmployeeResponseDto,
        List<EmployeeResponse> employees,
        List<FileTaskResponseDto> fileTaskResponseDtoList
) {
}
