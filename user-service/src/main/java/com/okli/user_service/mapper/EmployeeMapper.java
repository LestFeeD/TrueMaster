package com.okli.user_service.mapper;

import com.okli.user_service.dto.EmployeeClientDto;
import com.okli.user_service.dto.response.EmployeeListResponseDto;
import com.okli.user_service.dto.response.EmployeeResponse;
import com.okli.user_service.dto.response.MastersResponseDto;
import com.okli.user_service.dto.response.ResponsibleEmployeeResponseDto;
import com.okli.user_service.entity.Employee;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", uses = {
        RoleMapper.class
}, typeConversionPolicy = ReportingPolicy.IGNORE)
public interface EmployeeMapper {

    EmployeeClientDto toEmployeeClientDto(Employee employee);

    @Mappings({
            @Mapping(target = "roleResponseDtoList", source = "employee.roles"),
            @Mapping(
                    target = "post",
                    expression = "java(employee.getPost() != null ? employee.getPost().getName().getLabel() : null)"
            )
    })
    EmployeeListResponseDto toEmployeeDto(Employee employee);


    ResponsibleEmployeeResponseDto toRespoDto(Employee employee);

    MastersResponseDto toMasterDto(Employee employee);

    @Mappings({
            @Mapping(
                    target = "post",
                    expression = "java(employee.getPost() != null ? employee.getPost().getName().getLabel() : null)"
            )    })
    EmployeeResponse toEmployeeTaskDto(Employee employee);
}
