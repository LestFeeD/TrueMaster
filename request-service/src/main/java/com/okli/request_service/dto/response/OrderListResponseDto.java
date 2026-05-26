package com.okli.request_service.dto.response;

import com.okli.request_service.dto.client_dto.CounterpartyClientDto;
import com.okli.request_service.dto.client_dto.CustomerClientDto;
import com.okli.request_service.dto.client_dto.EmployeeClientDto;

import java.time.LocalDate;
import java.util.List;

public record OrderListResponseDto(
        Long id,
        String numberOrder,
        LocalDate dateOrder,
        String expiredDate,
        StatusResponseDto statusDto,
        List<MarkOrderResponseDto> markOrderResponseDto,
        CustomerClientDto clientDto,
        List<ModelResponseDto> modelResponseDtoList,
        List<EmployeeClientDto> workersDto,
        OrderFinanceDto orderFinanceDto
) {
}
