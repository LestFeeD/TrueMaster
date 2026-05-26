package com.okli.warehouse_service.controller;

import com.okli.warehouse_service.service.ImageProductService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ImageProductController {

    private final ImageProductService imageProductService;

    public ImageProductController(ImageProductService imageProductService) {
        this.imageProductService = imageProductService;
    }

    @DeleteMapping("/image-product/{imageProductId}")
    public ResponseEntity<Void> delete(@PathVariable("imageProductId") Long imageProductId, @RequestBody String fileName) {

        imageProductService.delete(fileName, imageProductId);

        return ResponseEntity.ok().build();
    }
}
