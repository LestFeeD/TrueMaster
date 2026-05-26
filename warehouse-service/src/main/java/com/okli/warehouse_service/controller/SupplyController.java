package com.okli.warehouse_service.controller;

import com.okli.warehouse_service.dto.create.SupplyCreateDto;
import com.okli.warehouse_service.dto.create.SupplyEntryCreateDto;
import com.okli.warehouse_service.dto.request.SupplyRequestDto;
import com.okli.warehouse_service.dto.response.SupplyListResponseDto;
import com.okli.warehouse_service.dto.response.SupplyResponseDto;
import com.okli.warehouse_service.dto.response.page_response.PageSupplyResponseDto;
import com.okli.warehouse_service.dto.update.SupplyEntryUpdateDto;
import com.okli.warehouse_service.service.SupplyService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class SupplyController {
    public final SupplyService service;

    public SupplyController(SupplyService service) {
        this.service = service;
    }



    @PostMapping("/supplies")
    public ResponseEntity<PageSupplyResponseDto> getSupplyEntryList(@RequestBody SupplyRequestDto requestDto)  {

        PageSupplyResponseDto pageSupplyResponseDto =  service.getSupplyEntryList(requestDto);
        return ResponseEntity.ok(pageSupplyResponseDto);
    }

    @GetMapping("/dashboard/supplies")
    public ResponseEntity<BigDecimal> getSuppliesSum(@RequestParam LocalDate startDate, @RequestParam LocalDate endDate)  {

        BigDecimal sum =  service.getSuppliesSum(startDate, endDate);
        return ResponseEntity.ok(sum);
    }

    @GetMapping("/supplies/{supplyEntryId}")
    public ResponseEntity<List<SupplyResponseDto>> getSupplies(@PathVariable("supplyEntryId") Long supplyEntryId)  {

        List<SupplyResponseDto> supplyResponseDto =  service.getSupplies(supplyEntryId);
        return ResponseEntity.ok(supplyResponseDto);
    }

    @GetMapping("/supplies-entry/{supplyEntryId}")
    public ResponseEntity<SupplyListResponseDto> getSuppliesEntry(@PathVariable("supplyEntryId") Long supplyEntryId)  {

        SupplyListResponseDto supplyResponseDto =  service.getSuppliesEntry(supplyEntryId);
        return ResponseEntity.ok(supplyResponseDto);
    }

    @PostMapping("/supply-entry")
    public ResponseEntity<Long> create(@RequestBody SupplyEntryCreateDto requestDto) {
        Long id = service.createSupplyEntry(requestDto);
        return ResponseEntity.status(HttpStatus.CREATED).body(id);
    }

    @PatchMapping("/supply/{supplyEntryId}")
    public ResponseEntity<Void> update(@PathVariable("supplyEntryId") Long supplyEntryId, @RequestBody SupplyEntryUpdateDto requestDto) {

        service.update(requestDto, supplyEntryId);

        return ResponseEntity.ok().build();
    }

    @PutMapping("/supply-entry/{supplyEntryId}/supplies")
    public ResponseEntity<Void> replaceSupplies(
            @PathVariable Long supplyEntryId,
            @RequestBody List<SupplyCreateDto> supplies) {
        service.replaceSupplies(supplyEntryId, supplies);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/supply/{supplyEntryId}")
    public ResponseEntity<Void> addNewSupply(@PathVariable("supplyEntryId") Long supplyEntryId, @RequestBody SupplyCreateDto requestDto) {

        service.createSupply(supplyEntryId, requestDto);
        return ResponseEntity.ok().build();
    }

    @CrossOrigin(origins = "http://127.0.0.1:5500")
    @DeleteMapping("/supply-entry/{supplyEntryId}")
    public ResponseEntity<Void> deleteSupplyEntry(@PathVariable("supplyEntryId") Long supplyEntryId) {

        service.deleteSupplyEntry(supplyEntryId);

        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/supply/{supplyId}")
    public ResponseEntity<Void> delete(@PathVariable("supplyId") Long supplyId) {

        service.delete(supplyId);

        return ResponseEntity.ok().build();
    }
}
