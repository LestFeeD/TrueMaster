package com.okli.request_service.controller;

import com.okli.request_service.dto.create.ProductMaterialCreateDto;
import com.okli.request_service.dto.response.ProductMaterialAllResponseDto;
import com.okli.request_service.dto.response.WorkAllResponseDto;
import com.okli.request_service.dto.update.PaymentUpdateDto;
import com.okli.request_service.dto.update.ProductMaterialUpdateDto;
import com.okli.request_service.service.ProductMaterialService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class ProductMaterialController {

    private final ProductMaterialService productMaterialService;

    public ProductMaterialController(ProductMaterialService productMaterialService) {
        this.productMaterialService = productMaterialService;
    }

    @GetMapping("/product-material/{productMaterialId}")
    public ResponseEntity<ProductMaterialAllResponseDto> getProductMaterial(@PathVariable("productMaterialId") Long productMaterialId) {
        ProductMaterialAllResponseDto responseDtos = productMaterialService.getProductMaterial(productMaterialId);
        return ResponseEntity.ok(responseDtos);
    }

    @PostMapping("/product-material/{orderId}")
    public ResponseEntity<Void> create(@PathVariable("orderId") Long orderId, @RequestBody ProductMaterialCreateDto dto) {

        productMaterialService.createProductMaterial(orderId, dto);
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/product-material/{productMaterialId}")
    public ResponseEntity<Void> update(@PathVariable("productMaterialId") Long productMaterialId, @RequestBody ProductMaterialUpdateDto dto) {

        productMaterialService.updateProductMaterial(productMaterialId, dto);

        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/product-material/{productMaterialId}")
    public ResponseEntity<Void> delete(@PathVariable("productMaterialId") Long productMaterialId) {

        productMaterialService.deleteProductMaterialUpdateDto(productMaterialId);

        return ResponseEntity.ok().build();
    }
}
