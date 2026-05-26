package com.okli.user_service.controller;

import com.okli.user_service.service.FileTaskService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class FileTaskController {
    private final FileTaskService fileTaskService;

    public FileTaskController(FileTaskService fileTaskService) {
        this.fileTaskService = fileTaskService;
    }

    @PostMapping("/task/{taskId}/fileTask")
    public ResponseEntity<Void> create(@PathVariable("taskId") Long taskId, @RequestPart("files") MultipartFile multipartFiles) {

        fileTaskService.create(multipartFiles, taskId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/fileTask/{fileTaskId}")
    public ResponseEntity<Void> delete(@PathVariable("fileTaskId") Long fileTaskId, @RequestBody String fileName) {

        fileTaskService.delete(fileName, fileTaskId);

        return ResponseEntity.ok().build();
    }
}
