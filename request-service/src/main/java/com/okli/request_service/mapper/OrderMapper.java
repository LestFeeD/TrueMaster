package com.okli.request_service.mapper;

import com.okli.request_service.dto.client_dto.CounterpartyClientDto;
import com.okli.request_service.dto.client_dto.CustomerClientDto;
import com.okli.request_service.dto.client_dto.EmployeeClientDto;
import com.okli.request_service.dto.client_dto.OrderClientDto;
import com.okli.request_service.dto.response.*;
import com.okli.request_service.entity.OrderCounterparty;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
@Mapper(componentModel = "spring",     uses = {
        StatusMapper.class,
        MarkMapper.class,
        ModelMapper.class,
        TypeMapper.class,
        WorkMapper.class,
        ProductMaterialMapper.class,
        FileOrderMapper.class,
        PaymentMapper.class
},
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface OrderMapper {

    @Mapping(source = "orderCounterparty.typeOrder", target = "typeOrderDto")
    @Mapping(source = "orderCounterparty.statusOrder", target = "statusDto")
    @Mapping(source = "orderCounterparty.markOrders", target = "marksOrder")
    @Mapping(source = "orderCounterparty.modelOrders", target = "modelDtoList")
    @Mapping(source = "orderCounterparty.works", target = "workDtoList")
    @Mapping(source = "orderCounterparty.payments", target = "paymentOrderResponseDtoList")
    @Mapping(source = "customer", target = "customerClientDto")
    @Mapping(source = "finance", target = "orderFinanceDto")
    @Mapping(source = "contributed", target = "contributed")
    @Mapping(target = "sumProductMaterial", source = "sumMaterials")
    @Mapping(target = "sumWork", source = "sumWorks")
    OrderInfoResponseDto toOrderInfoDto(
            OrderCounterparty orderCounterparty,
            CustomerClientDto customer,
            OrderFinanceDto finance,
            BigDecimal contributed,
            BigDecimal sumMaterials,
            BigDecimal sumWorks
    );

    @Mappings({
            @Mapping(source = "order.id", target = "id"),
            @Mapping(source = "order.statusOrder", target = "statusDto"),
            @Mapping(source = "order.markOrders", target = "markOrderResponseDto"),
            @Mapping(source = "order.modelOrders", target = "modelResponseDtoList"),
            @Mapping(source = "finance", target = "orderFinanceDto"),
            @Mapping(source = "client", target = "clientDto"),
            @Mapping(source = "expiredDate", target = "expiredDate"),
            @Mapping(source = "workers", target = "workersDto")
    })
    OrderListResponseDto toAllOrderDto(OrderCounterparty order, CustomerClientDto client, OrderFinanceDto finance, String expiredDate, List<EmployeeClientDto> workers);

    OrderClientDto toOrder(OrderCounterparty orderCounterparty);


}
