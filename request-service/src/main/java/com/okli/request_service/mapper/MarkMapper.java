package com.okli.request_service.mapper;

import com.okli.request_service.dto.response.MarkOrderResponseDto;
import com.okli.request_service.entity.MarkOrder;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface MarkMapper {

    @Mappings({
            @Mapping(source =  "mark.id" , target = "id"),
            @Mapping(source =  "mark.name" , target = "name")

    })
    MarkOrderResponseDto toMarkOrderDto(MarkOrder markOrder);
}
