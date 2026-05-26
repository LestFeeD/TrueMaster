package com.okli.user_service.dto.response.page_response;

import com.okli.user_service.dto.response.TaskListResponseDto;

import java.util.List;

public record PageTasksResponseDto(
        List<TaskListResponseDto> dtoList,
        int pageNumber,
        int elementToPage,
        int countPage,
        long countElements
) {
}
