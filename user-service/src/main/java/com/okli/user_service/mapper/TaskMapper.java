package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.EmployeeResponse;
import com.okli.user_service.dto.response.OrderClientDto;
import com.okli.user_service.dto.response.TaskListResponseDto;
import com.okli.user_service.dto.response.TaskResponseDto;
import com.okli.user_service.entity.Task;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@Mapper(componentModel = "spring",
        uses = {
        PriorityTaskMapper.class,
        StatusTaskMapper.class,
        FileTaskMapper.class,
                EmployeeMapper.class
        },
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface TaskMapper {

    @Mappings({
            @Mapping(source = "task.id", target = "id"),
            @Mapping(source = "task.statusTask", target = "statusTaskResponse"),
            @Mapping(source = "task.priorityTask", target = "priorityTaskResponseDto"),
            @Mapping(source = "orderClientDto", target = "orderClientDto"),
            @Mapping(source = "employeeResponses", target = "employees"),
            @Mapping(source = "expiredDate", target = "expiredDate")
    })
    TaskListResponseDto toTaskListDto(Task task, OrderClientDto orderClientDto, List<EmployeeResponse> employeeResponses, String expiredDate);

    @Mappings({
            @Mapping(source = "task.id", target = "id"),
            @Mapping(source = "task.statusTask", target = "statusTaskResponse"),
            @Mapping(source = "task.priorityTask", target = "priorityTaskResponseDto"),
            @Mapping(source = "orderClientDto", target = "orderClientDto"),
            @Mapping(source = "employeeResponses", target = "employees"),
            @Mapping(source = "expiredDate", target = "expiredDate"),
            @Mapping(source = "task.responsibleEmployee", target = "responsibleEmployeeResponseDto")

    })
    TaskResponseDto toTaskDto(Task task, OrderClientDto orderClientDto, List<EmployeeResponse> employeeResponses, String expiredDate);
}
