package com.okli.user_service.controller;

import com.okli.user_service.service.FileContractService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.net.URI;

@RestController
public class FileContractController {
    private final FileContractService fileContractService;

    public FileContractController(FileContractService fileContractService) {
        this.fileContractService = fileContractService;
    }

    @PostMapping("/contract/{contractId}/fileContract")
    public ResponseEntity<Void> create(@PathVariable("contractId") Long contractId, @RequestPart("files") MultipartFile multipartFiles) {

        fileContractService.create(multipartFiles, contractId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/fileContract/{fileContractId}")
    public ResponseEntity<Void> delete(@PathVariable("fileContractId") Long fileContractId, @RequestBody String fileName) {

        fileContractService.delete(fileName, fileContractId);

        return ResponseEntity.ok().build();
    }
}
