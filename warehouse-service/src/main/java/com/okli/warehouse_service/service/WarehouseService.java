package com.okli.warehouse_service.service;

import com.okli.warehouse_service.dto.request.WarehouseRequestDto;
import com.okli.warehouse_service.dto.response.ProductListDtoResponse;
import com.okli.warehouse_service.dto.response.WarehouseResponseDto;
import com.okli.warehouse_service.dto.response.page_response.PageProductResponseDto;
import com.okli.warehouse_service.dto.response.page_response.PageWarehouseResponseDto;
import com.okli.warehouse_service.entity.Product;
import com.okli.warehouse_service.entity.Warehouse;
import com.okli.warehouse_service.mapper.WarehouseMapper;
import com.okli.warehouse_service.repository.WarehouseRepository;
import com.okli.warehouse_service.specification.ProductSpecification;
import com.okli.warehouse_service.specification.WarehouseSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class WarehouseService {

    private final WarehouseRepository warehouseRepository;
    private final WarehouseMapper warehouseMapper;

    public WarehouseService(WarehouseRepository warehouseRepository, WarehouseMapper warehouseMapper) {
        this.warehouseRepository = warehouseRepository;
        this.warehouseMapper = warehouseMapper;
    }

    public PageWarehouseResponseDto getListWarehouse(WarehouseRequestDto requestDto) {
        Pageable pageable = PageRequest.of(requestDto.page(), requestDto.size(), Sort.by(Sort.Direction.fromString(requestDto.sortDirection()), requestDto.sortedField()));

        Specification<Warehouse> spec =
                WarehouseSpecification.warehouseSpecification(
                        requestDto.name()
                );

        Page<Warehouse> page =
                warehouseRepository.findAll(
                        spec,
                        pageable
                );

        List<WarehouseResponseDto> content =
                page.getContent()
                        .stream()
                        .map(warehouseMapper::toWarehouseDto)
                        .toList();


        return new PageWarehouseResponseDto(
                content,
                page.getNumber(),
                page.getSize(),
                page.getTotalPages(),
                page.getTotalElements()
        );
    }
}
