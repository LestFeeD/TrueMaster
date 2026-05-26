package com.okli.user_service.controller;

import com.okli.user_service.dto.create.TaskCreateDto;
import com.okli.user_service.dto.request.TaskRequestDto;
import com.okli.user_service.dto.response.PriorityTaskResponseDto;
import com.okli.user_service.dto.response.StatusTaskResponse;
import com.okli.user_service.dto.response.TaskResponseDto;
import com.okli.user_service.dto.response.TaskStatsResponseDto;
import com.okli.user_service.dto.response.page_response.PageTasksResponseDto;
import com.okli.user_service.dto.update.TaskUpdateDto;
import com.okli.user_service.service.TaskService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class TaskController {
    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }


    @GetMapping("/stats")
    public ResponseEntity<TaskStatsResponseDto> getTaskStats() {
        TaskStatsResponseDto stats = taskService.getTaskStats();
        return ResponseEntity.ok(stats);
    }

    @PostMapping("/tasks")
    public ResponseEntity<PageTasksResponseDto> getTasks(@RequestBody TaskRequestDto requestDto)  {

        PageTasksResponseDto pageTasksResponseDto =  taskService.getTasks(requestDto);
        return ResponseEntity.ok(pageTasksResponseDto);
    }



    @GetMapping("/task/{taskId}")
    public ResponseEntity<TaskResponseDto> getTask(@PathVariable("taskId") Long taskId)  {

        TaskResponseDto tasksResponseDto = taskService.getTask(taskId);
        return ResponseEntity.ok(tasksResponseDto);
    }

    @GetMapping("/priority-task")
    public ResponseEntity<List<PriorityTaskResponseDto>> getPriorityTasks() {
        List<PriorityTaskResponseDto> priorityTaskResponseDtoList = taskService.getPriorityTasks();
        return ResponseEntity.ok(priorityTaskResponseDtoList);
    }

    @GetMapping("/status-task")
    public ResponseEntity<List<StatusTaskResponse>> getStatusTasks() {
        List<StatusTaskResponse> statusTasks = taskService.getStatusTasks();
        return ResponseEntity.ok(statusTasks);
    }

    @PostMapping("/task")
    public ResponseEntity<Void> create(@RequestBody TaskCreateDto requestDto) {

        taskService.createTask( requestDto);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/task/{taskId}")
    public ResponseEntity<Void> update(@PathVariable("taskId") Long taskId, @RequestBody TaskUpdateDto requestDto) {

        taskService.updateTask(taskId, requestDto);

        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/task/{taskId}")
    public ResponseEntity<Void> delete(@PathVariable("taskId") Long taskId) {

        taskService.deleteTask(taskId);

        return ResponseEntity.ok().build();
    }
}
