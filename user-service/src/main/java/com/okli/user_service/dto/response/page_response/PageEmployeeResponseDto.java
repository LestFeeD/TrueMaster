package com.okli.user_service.dto.response.page_response;

import com.okli.user_service.dto.response.EmployeeListResponseDto;

import java.util.List;

public record PageEmployeeResponseDto(List<EmployeeListResponseDto> dtoList,
                                      int pageNumber,
                                      int elementToPage,
                                      int countPage,
                                      long countElements) {
}
