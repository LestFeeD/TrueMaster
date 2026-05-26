package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.PriorityTaskResponseDto;
import com.okli.user_service.entity.PriorityTask;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface PriorityTaskMapper {


    PriorityTaskResponseDto toPriorityTaskDto(PriorityTask priorityTask);

}
