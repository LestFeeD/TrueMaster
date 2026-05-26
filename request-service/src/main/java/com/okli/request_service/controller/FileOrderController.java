package com.okli.request_service.controller;

import com.okli.request_service.dto.create.CreateOrderFullDto;
import com.okli.request_service.service.FileOrderService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
public class FileOrderController {
    public final FileOrderService fileOrderService;

    public FileOrderController(FileOrderService fileOrderService) {
        this.fileOrderService = fileOrderService;
    }

    @PostMapping("/file-order")
    public ResponseEntity<Void> create(@RequestParam("orderId") Long orderId, @RequestPart("files") MultipartFile multipartFiles) {

        fileOrderService.createFileOrder( orderId, multipartFiles);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/file-order/{fileOrderId}")
    public ResponseEntity<Void> delete(@PathVariable("fileOrderId") Long fileOrderId, @RequestParam String fileName) {

        fileOrderService.deleteFileOrder(fileName, fileOrderId);

        return ResponseEntity.ok().build();
    }
}
