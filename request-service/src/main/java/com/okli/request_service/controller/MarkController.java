package com.okli.request_service.controller;

import com.okli.request_service.service.MarkService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
public class MarkController {
    public final MarkService markService;

    public MarkController(MarkService markService) {
        this.markService = markService;
    }

    @PostMapping("/mark/{markId}/{orderId}")
    public ResponseEntity<Void> create(@PathVariable("markId") Long markId, @PathVariable("orderId") Long orderId, @RequestParam LocalDate lastDay) {

        markService.addMarkInOrder(markId, orderId, lastDay);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/mark/{markId}/{orderId}")
    public ResponseEntity<Void> delete(@PathVariable("markId") Long markId, @PathVariable("orderId") Long orderId) {

        markService.deleteFromOrder(markId, orderId);

        return ResponseEntity.ok().build();
    }
}
