package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.StatusTaskResponse;
import com.okli.user_service.entity.StatusTask;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface StatusTaskMapper {


    StatusTaskResponse toStatusTaskDto(StatusTask statusTask);
}
