package com.okli.user_service.controller;

import com.okli.user_service.dto.EmployeeClientDto;
import com.okli.user_service.dto.create.EmployeeCreateDto;
import com.okli.user_service.dto.request.EmployeesRequestDto;
import com.okli.user_service.dto.request.LoginRequestDto;
import com.okli.user_service.dto.request.MasterRequestDto;
import com.okli.user_service.dto.response.EmployeeListResponseDto;
import com.okli.user_service.dto.response.MonthlyStat;
import com.okli.user_service.dto.response.RoleResponseDto;
import com.okli.user_service.dto.response.page_response.PageEmployeeResponseDto;
import com.okli.user_service.dto.response.page_response.PageMasterResponseDto;
import com.okli.user_service.dto.update.EmployeeUpdateDto;
import com.okli.user_service.security.MyUserDetails;
import com.okli.user_service.service.EmployeeService;
import org.apache.coyote.BadRequestException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.net.URI;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class EmployeeController {
    private final EmployeeService employeeService;

    public EmployeeController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }


    @GetMapping("/roles")
    public ResponseEntity<List<RoleResponseDto>> getRoles() {
        List<RoleResponseDto> responseDtos = employeeService.getRoles();
        return ResponseEntity.ok(responseDtos);
    }

    @GetMapping("/registration-date")
    public ResponseEntity<Long> getRegistrationDate(@RequestParam LocalDate date) {
        Long registrationDate =  employeeService.getRegistrationDate(date);
        return ResponseEntity.ok(registrationDate);

    }

    @PostMapping("/employees")
    public ResponseEntity<PageEmployeeResponseDto> getEmployees(@RequestBody EmployeesRequestDto requestDto)  {

        PageEmployeeResponseDto pageEmployeeResponseDto=  employeeService.getEmployees(requestDto);
        return ResponseEntity.ok(pageEmployeeResponseDto);
    }

    @PostMapping("/masters")
    public ResponseEntity<PageMasterResponseDto> getMasters(@RequestBody MasterRequestDto requestDto) {
        PageMasterResponseDto responseDtos = employeeService.getMasters(requestDto);
        return ResponseEntity.ok(responseDtos);
    }


    @GetMapping("/employee/{employeeId}")
    public ResponseEntity<EmployeeListResponseDto> getEmployee(@PathVariable("employeeId") Long employeeId)  {

        EmployeeListResponseDto employeeListResponseDto =  employeeService.getEmployee(employeeId);
        return ResponseEntity.ok(employeeListResponseDto);
    }

    @GetMapping("/employee/by-order/{orderId}")
    public ResponseEntity<List<EmployeeClientDto>> getEmployeeByOrder(@PathVariable("orderId") Long orderId)  {

        List<EmployeeClientDto> employee =  employeeService.getEmployeeByOrder(orderId);
        return ResponseEntity.ok(employee);
    }

    @PostMapping("/employee/by-ids")
    public ResponseEntity<Map<Long, EmployeeClientDto>> getEmployeesByIds(@RequestBody List<Long> ids)  {

        Map<Long, EmployeeClientDto> employeesByIds =  employeeService.getEmployeesByIds(ids);
        return ResponseEntity.ok(employeesByIds);
    }

    @GetMapping("/employee/by-work/{workId}")
    public ResponseEntity<EmployeeClientDto> getEmployeeByWork(@PathVariable("workId") Long workId)  {

        EmployeeClientDto employee =  employeeService.getEmployeeByWork(workId);
        return ResponseEntity.ok(employee);
    }

    @PostMapping("/employee")
    public ResponseEntity<Void> create(@RequestBody EmployeeCreateDto requestDto) {

        employeeService.createEmployee(requestDto);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/employee/{userId}")
    public ResponseEntity<Void> update(@PathVariable("userId") Long userId, @RequestBody EmployeeUpdateDto requestDto) {

        employeeService.updateEmployee(userId, requestDto);

        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/employee/{userId}")
    public ResponseEntity<Void> delete(@PathVariable("userId") Long userId) {

        employeeService.deleteEmployee(userId);

        return ResponseEntity.ok().build();
    }

    @PostMapping("/employee/{masterId}/task/{taskId}")
    public ResponseEntity<Void> addMasterInTask(@PathVariable("masterId") Long masterId, @PathVariable("taskId") Long taskId) {

        employeeService.addMasterInTask(masterId, taskId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/employee/{masterId}/task/{taskId}")
    public ResponseEntity<Void> deleteFromTask(@PathVariable("masterId") Long masterId, @PathVariable("taskId") Long taskId) {

        employeeService.deleteFromTask(masterId, taskId);

        return ResponseEntity.ok().build();
    }

    @PostMapping("/employee/{masterId}/order/{orderId}")
    public ResponseEntity<Void> addMasterInOrder(@PathVariable("masterId") Long masterId, @PathVariable("orderId") Long orderId ) {

        employeeService.addMasterInOrder(masterId, orderId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/employee/{masterId}/order/{orderId}")
    public ResponseEntity<Void> deleteFromOrder(@PathVariable("masterId") Long masterId, @PathVariable("orderId") Long orderId ) {

        employeeService.deleteFromOrder(masterId, orderId);

        return ResponseEntity.ok().build();
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, String>> login(@RequestBody LoginRequestDto requestDto) {
        String jwt = employeeService.loginUser(requestDto);
        return ResponseEntity.ok(Map.of("token", jwt));
    }



    @GetMapping("/employees-count")
    public List<MonthlyStat>  getVisitsCount(@RequestParam LocalDateTime start, @RequestParam LocalDateTime end) {
        return employeeService.getVisitsCountForDate(start, end);
    }
}
