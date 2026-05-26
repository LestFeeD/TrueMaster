package com.okli.warehouse_service.controller;

import com.okli.request_service.dto.client_dto.OrderClientDto;
import com.okli.request_service.dto.create.CreateOrderFullDto;
import com.okli.request_service.dto.request.OrdersRequestDto;
import com.okli.request_service.dto.response.OrderInfoResponseDto;
import com.okli.request_service.dto.response.page_response.PageOrderResponseDto;
import com.okli.request_service.dto.update.UpdateOrderDto;
import com.okli.warehouse_service.dto.ProductKafkaDto;
import com.okli.warehouse_service.dto.create.ProductCreateDto;
import com.okli.warehouse_service.dto.request.ProductRequestDto;
import com.okli.warehouse_service.dto.response.ProductResponseDto;
import com.okli.warehouse_service.dto.response.UnitMeasurementResponseDto;
import com.okli.warehouse_service.dto.response.page_response.PageProductResponseDto;
import com.okli.warehouse_service.dto.update.ProductUpdateDto;
import com.okli.warehouse_service.service.ProductService;
import com.okli.warehouse_service.service.UnitMeasurementService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.net.URI;
import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class ProductController {
    private final ProductService productService;
    private final UnitMeasurementService unitMeasurementService;

    public ProductController(ProductService productService, UnitMeasurementService unitMeasurementService) {
        this.productService = productService;
        this.unitMeasurementService = unitMeasurementService;
    }

    @GetMapping("/unit-measurements")
    public ResponseEntity<List<UnitMeasurementResponseDto>> getUnitMeasurements()  {

        List<UnitMeasurementResponseDto> unitMeasurementResponseDtoList =  unitMeasurementService.getUnit();
        return ResponseEntity.ok(unitMeasurementResponseDtoList);
    }

    @GetMapping("/products/by-material/{productId}")
    public ResponseEntity<ProductKafkaDto> getProductByProductMaterials(@PathVariable Long productId)  {

        ProductKafkaDto productKafkaDto =  productService.getProductByProductMaterials(productId);
        return ResponseEntity.ok(productKafkaDto);
    }

    @PostMapping("/products/by-materials")
    public ResponseEntity<Map<Long, ProductKafkaDto>> getProductsByProductMaterials(@RequestBody List<Long> productIds)  {

        Map<Long, ProductKafkaDto> materials =  productService.getProductsByProductMaterials(productIds);
        return ResponseEntity.ok(materials);
    }

    @PostMapping("/products")
    public ResponseEntity<PageProductResponseDto> getProductList(@RequestBody ProductRequestDto requestDto)  {

        PageProductResponseDto pageProductResponseDto =  productService.getProductList(requestDto);
        return ResponseEntity.ok(pageProductResponseDto);
    }

    @GetMapping("/product/{productId}")
    public ResponseEntity<ProductResponseDto> getProductById(@PathVariable("productId") Long productId)  {

        ProductResponseDto productResponseDto =  productService.getProductById(productId);
        return ResponseEntity.ok(productResponseDto);
    }

    @CrossOrigin(origins = "http://127.0.0.1:5500")
    @PostMapping("/product")
    public ResponseEntity<Long> create(@RequestPart("requestDto") ProductCreateDto requestDto, @RequestPart(value = "files", required = false) List<MultipartFile> multipartFiles) {

       Long id = productService.create( requestDto, multipartFiles);
        return ResponseEntity.status(HttpStatus.CREATED).body(id);
    }

    @CrossOrigin(origins = "http://127.0.0.1:5500")
    @PutMapping("/product/{productId}")
    public ResponseEntity<Void> update(@PathVariable("productId") Long productId, @RequestBody ProductUpdateDto requestDto) {

        productService.update(requestDto, productId);

        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/product/{productId}")
    public ResponseEntity<Void> delete(@PathVariable("productId") Long productId) {

        productService.delete(productId);

        return ResponseEntity.ok().build();
    }
}
