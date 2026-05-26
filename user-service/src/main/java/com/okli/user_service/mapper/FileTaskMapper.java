package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.FileTaskResponseDto;
import com.okli.user_service.entity.FileTask;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface FileTaskMapper {

    FileTaskResponseDto toFileTask(FileTask fileTask);
}
