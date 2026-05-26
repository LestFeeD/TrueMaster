package com.okli.warehouse_service.service;

import com.okli.warehouse_service.dto.ProductKafkaDto;
import com.okli.warehouse_service.dto.request.ProductRequestDto;
import com.okli.warehouse_service.dto.response.ProductListDtoResponse;
import com.okli.warehouse_service.dto.response.ProductResponseDto;
import com.okli.warehouse_service.dto.response.page_response.PageProductResponseDto;
import com.okli.warehouse_service.dto.update.ProductUpdateDto;
import com.okli.warehouse_service.dto.create.ProductCreateDto;
import com.okli.warehouse_service.entity.Product;
import com.okli.warehouse_service.entity.UnitMeasurement;
import com.okli.warehouse_service.entity.Warehouse;
import com.okli.warehouse_service.exceptions.NotFoundException;
import com.okli.warehouse_service.mapper.ProductMapper;
import com.okli.warehouse_service.repository.ProductRepository;
import com.okli.warehouse_service.repository.UnitMeasurementRepository;
import com.okli.warehouse_service.repository.WarehouseRepository;
import com.okli.warehouse_service.specification.ProductSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ProductService {
    private final ProductRepository productRepository;
    private final UnitMeasurementRepository unitMeasurementRepository;
    private final MinioFileStorageService minioFileStorageService;
    private final ImageProductService imageProductService;
    private final WarehouseRepository warehouseRepository;
    private final ProductMapper productMapper;


    public ProductService(ProductRepository productRepository, UnitMeasurementRepository unitMeasurementRepository, MinioFileStorageService minioFileStorageService, ImageProductService imageProductService, WarehouseRepository warehouseRepository, ProductMapper productMapper) {
        this.productRepository = productRepository;
        this.unitMeasurementRepository = unitMeasurementRepository;
        this.minioFileStorageService = minioFileStorageService;
        this.imageProductService = imageProductService;
        this.warehouseRepository = warehouseRepository;
        this.productMapper = productMapper;
    }

    public ProductKafkaDto getProductByProductMaterials(Long productId) {
        ProductKafkaDto productKafkaDto = productRepository.findProductDtoByProductId(productId);

        return productKafkaDto;
    }

    public Map<Long, ProductKafkaDto> getProductsByProductMaterials(List<Long> productIds) {

        if (productIds == null || productIds.isEmpty()) {
            return Collections.emptyMap();
        }

        List<ProductKafkaDto> products = productRepository.findProductDtoByProductIds(productIds);

        if (products == null) {
            return Collections.emptyMap();
        }

        return products.stream()
                .filter(p -> p.id() != null)
                .collect(Collectors.toMap(
                        ProductKafkaDto::id,
                        Function.identity(),
                        (existing, replacement) -> existing
                ));
    }


    public PageProductResponseDto getProductList(ProductRequestDto requestDto) {
        Pageable pageable = PageRequest.of(requestDto.page(), requestDto.size(), Sort.by(Sort.Direction.fromString(requestDto.sortDirection()), requestDto.sortedField()));

        Specification<Product> spec =
                ProductSpecification.productSpecification(
                        requestDto.name(),
                        requestDto.unitMeasurement()
                );

        Page<Product> page =
                productRepository.findAll(
                        spec,
                        pageable
                );

        List<ProductListDtoResponse> content =
                page.getContent()
                        .stream()
                        .map(productMapper::toProductListDto)
                        .toList();


        return new PageProductResponseDto(
                content,
                page.getNumber(),
                page.getSize(),
                page.getTotalPages(),
                page.getTotalElements()
        );
    }

    public ProductResponseDto getProductById(Long id) {
        Product product = productRepository.findById(id).orElseThrow(()-> new NotFoundException("Product not found by ID"));

        return productMapper.toProductDto(product);
    }


    @Transactional
    public Long create(ProductCreateDto createDto, List<MultipartFile> images) {

        if (productRepository.existsByNameIgnoreCase(createDto.name().trim())) {
            throw new IllegalStateException("Product with this name already exists");
        }

        UnitMeasurement unitMeasurement = unitMeasurementRepository.findById(createDto.unitMeasurementRequestDto().id()).orElseThrow(()-> new NotFoundException("UnitMeasurement not found by ID"));

        List<String> imageUrls = images == null ? List.of() :
                images.stream()
                        .map(minioFileStorageService::upload)
                        .toList();

//        Warehouse warehouse = warehouseRepository.findById(createDto.warehouseId()).orElseThrow(()-> new NotFoundException("Warehouse not found by ID"));


        Product product = Product.builder()
                .name(createDto.name())
                .unitMeasurement(unitMeasurement)
                .retailPrice(createDto.retailPrice())
                .purchasePrice(createDto.purchasePrice())
                .description(createDto.description())
                .build();

        productRepository.save(product);

        imageUrls.forEach(image -> imageProductService.create(image, product));
        return product.getId();
    }

    public void update(ProductUpdateDto updateDto, Long id) {
       Product product = productRepository.findById(id).orElseThrow(()-> new NotFoundException("Product not found by ID"));

        if(updateDto.name() != null && !updateDto.name().trim().isEmpty()) {

            product.setName(updateDto.name().trim());
        }

       if(updateDto.unitMeasurementRequestDto() != null) {
           UnitMeasurement unitMeasurement = unitMeasurementRepository.findById(updateDto.unitMeasurementRequestDto().id()).orElseThrow(()-> new NotFoundException("UnitMeasurement not found by ID"));
           product.setUnitMeasurement(unitMeasurement);
       }

        if (updateDto.retailPrice() != null) {
            if (updateDto.retailPrice().compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalArgumentException("Retail price cannot be less than 0");
            }
            product.setRetailPrice(updateDto.retailPrice()); // добавлено
        }

        if (updateDto.purchasePrice() != null) {
            if (updateDto.purchasePrice().compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalArgumentException("Purchase price cannot be less than 0");
            }
            product.setPurchasePrice(updateDto.purchasePrice()); // добавлено
        }
//
//        if(updateDto.warehouseId() != null) {
//            Warehouse warehouse = warehouseRepository.findById(updateDto.warehouseId()).orElseThrow(()-> new NotFoundException("Warehouse not found by ID"));
//            product.setWarehouse(warehouse);
//        }

       if(updateDto.description() != null) {
           product.setDescription(updateDto.description());
       }

       productRepository.save(product);
    }

    public void delete(Long id) {
        Product product = productRepository.findById(id).orElseThrow(()-> new NotFoundException("Product not found by ID"));
        productRepository.delete(product);
    }
    }
