package com.okli.user_service.service;

import com.okli.user_service.client.OrderClient;
import com.okli.user_service.dto.create.TaskCreateDto;
import com.okli.user_service.dto.request.TaskRequestDto;
import com.okli.user_service.dto.response.*;
import com.okli.user_service.dto.response.page_response.PageTasksResponseDto;
import com.okli.user_service.dto.update.TaskUpdateDto;
import com.okli.user_service.entity.Employee;
import com.okli.user_service.entity.PriorityTask;
import com.okli.user_service.entity.StatusTask;
import com.okli.user_service.entity.Task;
import com.okli.user_service.exceptions.NotFoundException;
import com.okli.user_service.mapper.EmployeeMapper;
import com.okli.user_service.mapper.PriorityTaskMapper;
import com.okli.user_service.mapper.StatusTaskMapper;
import com.okli.user_service.mapper.TaskMapper;
import com.okli.user_service.repository.EmployeeRepository;
import com.okli.user_service.repository.PriorityTaskRepository;
import com.okli.user_service.repository.StatusTaskRepository;
import com.okli.user_service.repository.TaskRepository;
import com.okli.user_service.specification.TaskSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final OrderClient client;
    private final StatusTaskRepository statusTaskRepository;
    private final PriorityTaskRepository priorityTaskRepository;
    private final EmployeeRepository employeeRepository;
    private final TaskMapper taskMapper;
    private final EmployeeMapper employeeMapper;
    private final PriorityTaskMapper priorityTaskMapper;
    private final StatusTaskMapper statusTaskMapper;

    public TaskService(TaskRepository taskRepository, OrderClient client, StatusTaskRepository statusTaskRepository, PriorityTaskRepository priorityTaskRepository, EmployeeRepository employeeRepository, TaskMapper taskMapper, EmployeeMapper employeeMapper, PriorityTaskMapper priorityTaskMapper, StatusTaskMapper statusTaskMapper) {
        this.taskRepository = taskRepository;
        this.client = client;
        this.statusTaskRepository = statusTaskRepository;
        this.priorityTaskRepository = priorityTaskRepository;
        this.employeeRepository = employeeRepository;
        this.taskMapper = taskMapper;
        this.employeeMapper = employeeMapper;
        this.priorityTaskMapper = priorityTaskMapper;
        this.statusTaskMapper = statusTaskMapper;
    }

    public TaskStatsResponseDto getTaskStats() {
        long total = taskRepository.countTotal();
        long inProgress = taskRepository.countByStatusName("В работе");
        long completed = taskRepository.countByStatusName("Завершено");
        return new TaskStatsResponseDto(total, inProgress, completed);
    }

    public TaskResponseDto getTask(Long id) {
        Task task = taskRepository.findById(id).orElseThrow(()-> new NotFoundException("Task not found by ID"));

        long days = ChronoUnit.DAYS.between(LocalDate.now(), task.getDate());
        String expired = String.valueOf(days);


        Map<Long, OrderClientDto> orders =
                client.getOrderByIds(Collections.singleton(task.getOrderId()));

        List<EmployeeResponse> employees =
                task.getEmployees().stream()
                        .map(employeeMapper::toEmployeeTaskDto)
                        .toList();

      return   taskMapper.toTaskDto(task, orders.get(task.getOrderId()), employees, expired);
    }

    public List<PriorityTaskResponseDto> getPriorityTasks() {
        List<PriorityTask> priorityTasks = priorityTaskRepository.findAll();
        return priorityTasks.stream()
                .map(priorityTaskMapper::toPriorityTaskDto)
                .toList();
    }

    public List<StatusTaskResponse> getStatusTasks() {
        List<StatusTask> statusTasks = statusTaskRepository.findAll();
        return statusTasks.stream()
                .map(statusTaskMapper::toStatusTaskDto)
                .toList();
    }

    public PageTasksResponseDto getTasks(TaskRequestDto requestDto) {
        Pageable pageable = PageRequest.of(requestDto.page(), requestDto.size(), Sort.by(Sort.Direction.fromString(requestDto.sortDirection()), requestDto.sortedField()));

        Specification<Task> spec = TaskSpecification.taskSpecification(
                requestDto.expired(),
                requestDto.name(),
                requestDto.date(),
                requestDto.comment(),
                requestDto.statusNames(),
                requestDto.priorityNames(),
                requestDto.orderId(),
                requestDto.employeeIds()
        );

        Page<Task> tasksPage = taskRepository.findAll(spec, pageable);


        Set<Long> orderIds =
                tasksPage.stream()
                        .map(Task::getOrderId)
                        .collect(Collectors.toSet());

        Map<Long, OrderClientDto> orders =
                client.getOrderByIds(orderIds);



        List<TaskListResponseDto> content = tasksPage.getContent().stream()
                .map(task -> {


                    long days = ChronoUnit.DAYS.between(LocalDate.now(), task.getDate());
                    String expired = String.valueOf(days);

                    List<EmployeeResponse> employees =
                            task.getEmployees().stream()
                                    .map(employeeMapper::toEmployeeTaskDto)
                                    .toList();

                   return taskMapper.toTaskListDto(task, orders.get(task.getOrderId()), employees, expired);

                })
                .toList();

        return new PageTasksResponseDto(
                content,
                tasksPage.getNumber(),
                tasksPage.getSize(),
                tasksPage.getTotalPages(),
                tasksPage.getTotalElements()
        );

    }
    public void createTask(TaskCreateDto createDto) {
        StatusTask statusTask = statusTaskRepository.findById(createDto.getStatusTaskId()).orElseThrow(()-> new NotFoundException("StatusTask not found by ID"));
        PriorityTask priorityTask = priorityTaskRepository.findById(createDto.getPriorityTaskId()).orElseThrow(()-> new NotFoundException("PriorityTask not found by ID"));
        List<Employee> employees = new ArrayList<>();




        Task taskBuilder = Task.builder()
                .name(createDto.getName())
                .date(createDto.getDate())
                .comment(createDto.getComment())
                .statusTask(statusTask)
                .priorityTask(priorityTask).build();

        if(createDto.getResponsibleEmployeeId() != null) {
            Employee employee = employeeRepository.findById(createDto.getResponsibleEmployeeId()).orElseThrow(()-> new NotFoundException("ResponsibleEmployee not found by ID"));
            taskBuilder.setResponsibleEmployee(employee);
        }

        for(Long id : createDto.getEmployeeIds()) {
            Employee employee = employeeRepository.findById(id).orElseThrow();
            employees.add(employee);

        }

        taskBuilder.setEmployees(employees);

        if (createDto.getOrderId() != null) {
            ExistsResponse response = client.getExistOrderById(createDto.getOrderId());
            if (response != null && response.exists()) {
                taskBuilder.setOrderId(createDto.getOrderId());
            }
        }


        taskRepository.save(taskBuilder);
    }

    public void updateTask(Long taskId, TaskUpdateDto updateDto) {
        Task task = taskRepository.findById(taskId).orElseThrow(()-> new NotFoundException("Task not found by ID"));

        if(updateDto.getName() != null && !updateDto.getName().isEmpty()) {
            task.setName(updateDto.getName());
        }

        if(updateDto.getComment() != null && !updateDto.getComment().isEmpty()) {
            task.setComment(updateDto.getComment());
        }

        if(updateDto.getDate() != null) {
            task.setDate(updateDto.getDate());
        }

        if(updateDto.getPriorityTaskId() != null) {
            PriorityTask priorityTask = priorityTaskRepository.findById(updateDto.getPriorityTaskId()).orElseThrow(()-> new NotFoundException("PriorityTask not found by ID"));
            task.setPriorityTask(priorityTask);
        }

        if(updateDto.getStatusTaskId() != null) {
            StatusTask statusTask = statusTaskRepository.findById(updateDto.getStatusTaskId()).orElseThrow(()-> new NotFoundException("StatusTask not found by ID"));
            task.setStatusTask(statusTask);
        }

        if (updateDto.getResponsibleEmployeeId() != null) {
            Employee emp = employeeRepository.findById(updateDto.getResponsibleEmployeeId()).orElseThrow(()-> new NotFoundException("Employee not found by ID"));
            task.setResponsibleEmployee(emp);
        } else {
            task.setResponsibleEmployee(null);
        }
        if (updateDto.getEmployeeIds() != null) {
            List<Employee> employees = employeeRepository.findAllById(updateDto.getEmployeeIds());
            task.setEmployees(employees);
        }
        taskRepository.save(task);

    }

    public void deleteTask(Long taskId) {
        Task task = taskRepository.findById(taskId).orElseThrow(()-> new NotFoundException("Task not found by ID"));

        taskRepository.delete(task);
    }
}
