package com.okli.user_service.service;

import com.okli.user_service.dto.EmployeeClientDto;
import com.okli.user_service.dto.create.EmployeeCreateDto;
import com.okli.user_service.dto.request.EmployeesRequestDto;
import com.okli.user_service.dto.request.LoginRequestDto;
import com.okli.user_service.dto.request.MasterRequestDto;
import com.okli.user_service.dto.response.EmployeeListResponseDto;
import com.okli.user_service.dto.response.MastersResponseDto;
import com.okli.user_service.dto.response.MonthlyStat;
import com.okli.user_service.dto.response.RoleResponseDto;
import com.okli.user_service.dto.response.page_response.PageEmployeeResponseDto;
import com.okli.user_service.dto.response.page_response.PageMasterResponseDto;
import com.okli.user_service.dto.update.EmployeeUpdateDto;
import com.okli.user_service.entity.Employee;
import com.okli.user_service.entity.Post;
import com.okli.user_service.entity.Role;
import com.okli.user_service.entity.UserVisit;
import com.okli.user_service.exceptions.BadRequestException;
import com.okli.user_service.exceptions.NotFoundException;
import com.okli.user_service.exceptions.UnauthorizedException;
import com.okli.user_service.mapper.EmployeeMapper;
import com.okli.user_service.mapper.RoleMapper;
import com.okli.user_service.repository.*;
import com.okli.user_service.security.MyUserDetails;
import com.okli.user_service.specification.EmployeeSpecification;
import com.okli.user_service.util.JwtUtils;
import com.okli.user_service.util.PasswordChecker;

import jakarta.transaction.Transactional;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

//TODO: Сделать метод выручки для сотрудника (в пользователяз можно глянуть)
//TODO: Сделать последние посещение пользователя в выводе списка
@Service
public class EmployeeService implements UserDetailsService  {
    private final EmployeeRepository employeeRepository;
    private final CounterpartyRepository counterpartyRepository;
    private final EmployeeMapper employeeMapper;
    private final PasswordChecker passwordChecker;
    private final PostRepository postRepository;
    private final RoleRepository roleRepository;
    private final RoleMapper roleMapper;
    private final JwtUtils jwtUtils;
    private final AuthenticationManager authenticate;
    private final UserVisitRepository userVisitRepository;
    public EmployeeService(EmployeeRepository employeeRepository, CounterpartyRepository counterpartyRepository, EmployeeMapper employeeMapper, PasswordChecker passwordChecker, PostRepository postRepository, RoleRepository roleRepository, RoleMapper roleMapper, JwtUtils jwtUtils, @Lazy AuthenticationManager authenticate, UserVisitRepository userVisitRepository) {
        this.employeeRepository = employeeRepository;
        this.counterpartyRepository = counterpartyRepository;
        this.employeeMapper = employeeMapper;
        this.passwordChecker = passwordChecker;
        this.postRepository = postRepository;
        this.roleRepository = roleRepository;
        this.roleMapper = roleMapper;
        this.jwtUtils = jwtUtils;
        this.authenticate = authenticate;
        this.userVisitRepository = userVisitRepository;
    }

    public List<RoleResponseDto> getRoles() {
        List<Role> roles = roleRepository.findAll();
        return roles.stream()
                .map(roleMapper::toRoleDto)
                .toList();
    }

    public Long getRegistrationDate(LocalDate date) {
        return employeeRepository.countByRegistrationDate(date);
    }


    public PageEmployeeResponseDto getEmployees(EmployeesRequestDto requestDto) {
        Pageable pageable = PageRequest.of(requestDto.page(), requestDto.size(), Sort.by(Sort.Direction.fromString(requestDto.sortDirection()), requestDto.sortedField()));

        Specification<Employee> spec =
                EmployeeSpecification.employeeSpecification(
                        requestDto.name(),
                        requestDto.surname(),
                        requestDto.contactNumber(),
                        requestDto.post(),
                        requestDto.comment(),
                        requestDto.roleNames()
                );

        Page<Employee> page =
                employeeRepository.findAll(
                        spec,
                        pageable
                );

        List<EmployeeListResponseDto> content =
                page.getContent()
                        .stream()
                        .map(employeeMapper::toEmployeeDto)
                        .toList();


        return new PageEmployeeResponseDto(
                content,
                page.getNumber(),
                page.getSize(),
                page.getTotalPages(),
                page.getTotalElements()
        );
    }

    public PageMasterResponseDto getMasters(MasterRequestDto requestDto) {
        Pageable pageable = PageRequest.of(requestDto.page(), requestDto.size(), Sort.by(Sort.Direction.fromString(requestDto.sortDirection()), requestDto.sortedField()));

        Specification<Employee> spec =
                EmployeeSpecification.employeeMasterSpecification(
                        requestDto.name(),
                        requestDto.surname()
                );

        Page<Employee> page =
                employeeRepository.findAll(
                        spec,
                        pageable
                );

        List<MastersResponseDto> content =
                page.getContent()
                        .stream()
                        .map(employeeMapper::toMasterDto)
                        .toList();


        return new PageMasterResponseDto(
                content,
                page.getNumber(),
                page.getSize(),
                page.getTotalPages(),
                page.getTotalElements()
        );
    }

    public EmployeeListResponseDto getEmployee(Long id) {
        Employee employee = employeeRepository.findById(id).orElseThrow(()-> new NotFoundException("Employee not found by ID"));
        return employeeMapper.toEmployeeDto(employee);
    }

    ///employee/by-work/{workId}"
    public List<EmployeeClientDto> getEmployeeByOrder(Long orderId) {
        List<Employee> employees = employeeRepository.findEmployeesByOrder(orderId);

        return employees.stream()
                .map(employeeMapper::toEmployeeClientDto)
                .toList();

    }

    ///     @PostMapping("/employee/by-ids")
    public Map<Long, EmployeeClientDto> getEmployeesByIds(List<Long> ids) {
        List<EmployeeClientDto> employees = employeeRepository.findEmployeeDtoByEmployeeIds(ids);

        return employees.stream()
                .collect(Collectors.toMap(EmployeeClientDto::id, Function.identity()));

    }

    ///employee/by-work/{workId}"
    public EmployeeClientDto getEmployeeByWork(Long workId) {
        Employee employee = employeeRepository.findEmployeeByWorker(workId);
        return employeeMapper.toEmployeeClientDto(employee);
    }

    public void createEmployee(EmployeeCreateDto createDto)  {

        Post post = postRepository.findById(createDto.getPostId()).orElseThrow(()-> new NotFoundException("Post not found by ID"));
        if(employeeRepository.findByEmail(createDto.getEmail()).isPresent()) {
            throw new BadRequestException("The user with this email already exists.");
        }
        List<Role> roles = roleRepository.findAllById(createDto.getRoleId());

        String encodedPassword = passwordChecker.encode(createDto.getPassword());

        Employee employee = Employee.builder()
                .name(createDto.getName())
                .surname(createDto.getSurname())
                .post(post)
                .email(createDto.getEmail())
                .contactNumber(createDto.getContactNumber())
                .password(encodedPassword)
                .comment(createDto.getComment())
                .roles(new HashSet<>(roles))
                .build();

        employeeRepository.save(employee);

    }

    public void updateEmployee(Long userId, EmployeeUpdateDto requestDto) {
        Employee employee = employeeRepository.findById(userId).orElseThrow(()-> new NotFoundException("Employee not found by ID"));

        if(requestDto.getName() != null && !requestDto.getName().isEmpty()) {
            employee.setName(requestDto.getName());
        }

        if(requestDto.getSurname() != null && !requestDto.getSurname().isEmpty()) {
            employee.setSurname(requestDto.getSurname());
        }

        if(requestDto.getPostId() != null ) {
            Post post = postRepository.findById(requestDto.getPostId()).orElseThrow(()-> new NotFoundException("Post not found by ID"));
            employee.setPost(post);
        }

        if(requestDto.getEmail() != null && !requestDto.getEmail().isEmpty()) {
            employee.setEmail(requestDto.getEmail());
        }

        if(requestDto.getContactNumber() != null && !requestDto.getContactNumber().isEmpty()) {
            employee.setContactNumber(requestDto.getContactNumber());
        }

        if(requestDto.getPassword() != null && !requestDto.getPassword().isEmpty()) {
            String encodedPassword = passwordChecker.encode(requestDto.getPassword());
            employee.setPassword(encodedPassword);
        }

        if(requestDto.getComment() != null) {
            employee.setComment(requestDto.getComment());
        }

        List<Role> roles = roleRepository.findAllById(requestDto.getRoleId());

        if (roles.size() != requestDto.getRoleId().size()) {
            throw new NotFoundException("One or more roles not found");
        }

        employee.setRoles(new HashSet<>(roles));
        employeeRepository.save(employee);
    }

    public void deleteEmployee(Long id) {
        Employee employee = employeeRepository.findById(id).orElseThrow(()-> new NotFoundException("Employee not found by ID"));
        employeeRepository.delete(employee);
    }


    @Transactional
    public void deleteFromOrder(Long masterId, Long orderId) {


        employeeRepository.deleteByOrderAndEmployee(orderId, masterId);

    }

    public void deleteFromTask(Long masterId, Long taskId) {
        employeeRepository.deleteByTaskAndEmployee(masterId, taskId);

    }


    public void addMasterInOrder(Long masterId, Long orderId) {
        employeeRepository.insertEmployeeOrder(masterId, orderId);
    }

    public void addMasterInTask(Long masterId, Long taskId) {
        employeeRepository.insertEmployeeTask(masterId, taskId);
    }

    @Transactional
    public String loginUser(LoginRequestDto requestDto)  {
        if (requestDto.email() == null || requestDto.password() == null) {
            throw new BadRequestException("Email and password must not be null");
        }

        try {
            Authentication authentication = authenticate.authenticate(
                    new UsernamePasswordAuthenticationToken(requestDto.email(), requestDto.password()));

            if (authentication.isAuthenticated()) {
                MyUserDetails userDetails = (MyUserDetails) authentication.getPrincipal();
                UserVisit visit = new UserVisit();
                visit.setUserId(userDetails.getIdUser());
                visit.setVisitTime(LocalDateTime.now());
                userVisitRepository.save(visit);

                return jwtUtils.generateToken(authentication);
            } else {
                throw new UnauthorizedException("User is not registered");
            }
        } catch (BadCredentialsException ex) {
            throw new UnauthorizedException("Invalid email or password");
        }
    }
    public List<MonthlyStat> getVisitsCountForDate(@RequestParam LocalDateTime start, @RequestParam LocalDateTime end) {
        return userVisitRepository.countVisitsByMonthBetween(start, end);
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        Employee employee = employeeRepository.findByEmail(email).orElseThrow(() -> new UsernameNotFoundException(
                String.format("User '%s' not found", email)
        ));

//        logger.info("User found: {}", user.getEmail());
//        logger.info("Stored password: {}", user.getPassword());
        return MyUserDetails.buildUserDetails(employee);
    }
}
