package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.RoleResponseDto;
import com.okli.user_service.entity.Role;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface RoleMapper {

    RoleResponseDto toRoleDto(Role role);

}
