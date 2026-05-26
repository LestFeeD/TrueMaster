package com.okli.user_service.controller;

import com.okli.user_service.service.FileCounterpartyService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class FileCounterpartyController {
    private final FileCounterpartyService fileCounterpartyService;

    public FileCounterpartyController(FileCounterpartyService fileCounterpartyService) {
        this.fileCounterpartyService = fileCounterpartyService;
    }

    @PostMapping("/counterparty/{counterpartyId}/fileCounterparty")
    public ResponseEntity<Void> create(@PathVariable("counterpartyId") Long counterpartyId, @RequestPart("files") MultipartFile multipartFiles) {

        fileCounterpartyService.create(multipartFiles, counterpartyId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/fileCounterparty/{fileCounterpartyId}")
    public ResponseEntity<Void> delete(@PathVariable("fileCounterpartyId") Long fileCounterpartyId, @RequestBody String fileName) {

        fileCounterpartyService.delete(fileName, fileCounterpartyId);

        return ResponseEntity.ok().build();
    }
}
