package com.okli.request_service.mapper;

import com.okli.request_service.dto.response.ModelInfoResponseDto;
import com.okli.request_service.dto.response.ModelResponseDto;
import com.okli.request_service.entity.Model;
import com.okli.request_service.entity.ModelOrder;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface ModelMapper {

    @Mappings({
            @Mapping(source =  "model.id" , target = "modelId"),
            @Mapping(source =  "model.name" , target = "nameModel")
    })
    ModelResponseDto toModelAllDto(ModelOrder modelOrder);

    @Mapping(source =  "id" , target = "modelId")
    @Mapping(source =  "name" , target = "nameModel")
    ModelInfoResponseDto toModel(Model model);
}
