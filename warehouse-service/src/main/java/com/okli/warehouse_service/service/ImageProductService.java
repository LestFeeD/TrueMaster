package com.okli.warehouse_service.service;

import com.okli.warehouse_service.entity.ImageProduct;
import com.okli.warehouse_service.entity.Product;
import com.okli.warehouse_service.exceptions.NotFoundException;
import com.okli.warehouse_service.repository.ImageProductRepository;
import org.springframework.stereotype.Service;

@Service
public class ImageProductService {
    private final ImageProductRepository imageProductRepository;
    private final MinioFileStorageService minioFileStorageService;

    public ImageProductService(ImageProductRepository imageProductRepository, MinioFileStorageService minioFileStorageService) {
        this.imageProductRepository = imageProductRepository;
        this.minioFileStorageService = minioFileStorageService;
    }

    public void create(String fileName, Product product) {
        ImageProduct imageProduct = ImageProduct.builder()
                .name(fileName)
                .product(product)
                .build();

        imageProductRepository.save(imageProduct);
    }

    public void delete(String fileName, Long id) {
        minioFileStorageService.delete(fileName);

        ImageProduct imageProduct = imageProductRepository.findById(id).orElseThrow(()-> new NotFoundException("ImageProduct not found by ID"));
        imageProductRepository.delete(imageProduct);
    }
}
