package com.okli.request_service.dto.create;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record OrderCreateDto (
    //TODO: Сама формруется а не самому писать    LocalDate dateOrder,
        @Size(max = 600, message = "Order description must not exceed 600 characters")
        String orderDescription,
        @Size(max = 600, message = "Reason order description must not exceed 600 characters")
        String reasonOrder,
        @Size(max = 600, message = "Product condition must not exceed 600 characters")
        String productCondition,
        @Size(max = 600, message = "Note must not exceed 600 characters")
        String note,
        List<Long> idsModel,
        @NotNull(message = "Type of order is required")
        Long idTypeOrder, //todo: может убрать тип заказа
        List<Long> idsMarks,
        LocalDate lastDay

) {

}
