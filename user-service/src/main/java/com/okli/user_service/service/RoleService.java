package com.okli.user_service.service;


import com.okli.user_service.dto.response.RoleResponseDto;
import com.okli.user_service.entity.Employee;
import com.okli.user_service.entity.Role;
import com.okli.user_service.exceptions.NotFoundException;
import com.okli.user_service.mapper.RoleMapper;
import com.okli.user_service.repository.EmployeeRepository;
import com.okli.user_service.repository.RoleRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

@Service
public class RoleService {

    private final RoleRepository roleRepository;
    private final EmployeeRepository employeeRepository;
    private final RoleMapper roleMapper;

    public RoleService(RoleRepository roleRepository, EmployeeRepository employeeRepository, RoleMapper roleMapper) {
        this.roleRepository = roleRepository;
        this.employeeRepository = employeeRepository;
        this.roleMapper = roleMapper;
    }


 /*   public List<RoleResponseDto> roleList() {
        List<Role> roles = roleRepository.findAll();

        List<RoleResponseDto> roleResponseDtoList = roles.stream()
                .map(roleMapper::toRoleDto)
                .toList();

        return roleResponseDtoList;
    }*/

    public List<RoleResponseDto> getRolesNotAssignedToEmployee(Long employeeId) {

        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new NotFoundException("Employee not found"));

        List<Role> allRoles = roleRepository.findAll();

        Set<Role> assignedRoles = employee.getRoles();

        List<RoleResponseDto> unassignedRoles = allRoles.stream()
                .filter(role -> !assignedRoles.contains(role))
                .map(roleMapper::toRoleDto)
                .toList();

        return unassignedRoles;
    }


}
