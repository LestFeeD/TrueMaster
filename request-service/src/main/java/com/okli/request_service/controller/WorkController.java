package com.okli.request_service.controller;

import com.okli.request_service.dto.create.CreateOrderFullDto;
import com.okli.request_service.dto.create.WorkCreateDto;
import com.okli.request_service.dto.response.WorkAllResponseDto;
import com.okli.request_service.dto.update.UpdateOrderDto;
import com.okli.request_service.dto.update.WorkUpdateDto;
import com.okli.request_service.service.WorkService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.net.URI;
import java.util.List;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class WorkController {

    private final WorkService workService;

    public WorkController(WorkService workService) {
        this.workService = workService;
    }


    @GetMapping("/work/{workId}")
    public ResponseEntity<WorkAllResponseDto> getRoles(@PathVariable("workId") Long workId) {
        WorkAllResponseDto responseDtos = workService.getWork(workId);
        return ResponseEntity.ok(responseDtos);
    }

    @PostMapping("/order/work/{orderId}")
    public ResponseEntity<Void> create(@PathVariable("orderId") Long orderId, @RequestBody WorkCreateDto requestDto) {

        workService.createWork( orderId, requestDto);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/work/{workId}")
    public ResponseEntity<Void> update(@PathVariable("workId") Long workId, @RequestBody WorkUpdateDto requestDto) {

        workService.updateWork(workId, requestDto);

        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/work/{workId}")
    public ResponseEntity<Void> delete(@PathVariable("workId") Long workId) {

        workService.deleteByWorkId(workId);

        return ResponseEntity.ok().build();
    }
}
