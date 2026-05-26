package com.okli.request_service.mapper;

import com.okli.request_service.dto.response.PaymentListResponseDto;
import com.okli.request_service.dto.response.PaymentOrderResponseDto;
import com.okli.request_service.dto.response.PaymentResponseDto;
import com.okli.request_service.entity.Payment;
import com.okli.request_service.entity.PaymentMethod;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface PaymentMapper {
    @Mappings({
            @Mapping(source =  "paymentMethod.name" , target = "paymentMethod"),
    })
    PaymentOrderResponseDto toPaymentOrderDto(Payment payment);

    PaymentResponseDto toPaymentMethodDto(PaymentMethod payment);

    @Mappings({
            @Mapping(source =  "paymentMethod.name" , target = "paymentMethod"),
            @Mapping(source =  "orderCounterparty.numberOrder" , target = "orderName"),

    })
    PaymentListResponseDto toPaymentsDto(Payment payment);

}
