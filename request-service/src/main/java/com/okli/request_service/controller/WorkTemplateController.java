package com.okli.request_service.controller;

import com.okli.request_service.dto.create.WorkTemplateCreateDto;
import com.okli.request_service.dto.request.WorkTemplateRequestDto;
import com.okli.request_service.dto.response.WorkTemplatesResponseDto;
import com.okli.request_service.dto.response.page_response.PageWorkTemplateResponseDto;
import com.okli.request_service.dto.update.WorkTemplateUpdateDto;
import com.okli.request_service.service.WorkTemplateService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class WorkTemplateController {

    private final WorkTemplateService workTemplateService;

    public WorkTemplateController(WorkTemplateService workTemplateService) {
        this.workTemplateService = workTemplateService;
    }

    @PostMapping("/workTemplates")
    public ResponseEntity<PageWorkTemplateResponseDto> getWorkTemplate(@RequestBody WorkTemplateRequestDto requestDto)  {

        PageWorkTemplateResponseDto pageOrderResponseDto =  workTemplateService.getWorkTemplate(requestDto);
        return ResponseEntity.ok(pageOrderResponseDto);
    }

    @GetMapping("/workTemplate/{workTemplateId}")
    public ResponseEntity<WorkTemplatesResponseDto> getWorkTemplateById(@PathVariable("workTemplateId") Long workTemplateId)  {

        WorkTemplatesResponseDto workTemplatesResponseDto =  workTemplateService.getWorkTemplateById(workTemplateId);
        return ResponseEntity.ok(workTemplatesResponseDto);
    }

    @PostMapping("/workTemplate")
    public ResponseEntity<Void> create(@RequestBody WorkTemplateCreateDto requestDto) {

        workTemplateService.create( requestDto);
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/workTemplate/{workTemplateId}")
    public ResponseEntity<Void> update(@PathVariable("workTemplateId") Long workTemplateId, @RequestBody WorkTemplateUpdateDto updateDto) {

        workTemplateService.update(updateDto, workTemplateId);

        return ResponseEntity.ok().build();
    }


}
