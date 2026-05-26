package com.okli.request_service.service;

import com.okli.request_service.aspect.AuditLog;
import com.okli.request_service.client.ProductClient;
import com.okli.request_service.dto.client_dto.ProductClientDto;
import com.okli.request_service.dto.create.ProductMaterialCreateDto;
import com.okli.request_service.dto.response.ProductMaterialAllResponseDto;
import com.okli.request_service.dto.response.WorkAllResponseDto;
import com.okli.request_service.dto.update.ProductMaterialUpdateDto;
import com.okli.request_service.entity.OrderCounterparty;
import com.okli.request_service.entity.ProductMaterial;
import com.okli.request_service.entity.Work;
import com.okli.request_service.entity.enums.DiscountType;
import com.okli.request_service.event.producer.ProductEventProducer;
import com.okli.request_service.exceptions.NotFoundException;
import com.okli.request_service.mapper.ProductMaterialMapper;
import com.okli.request_service.repository.OrderCounterpartyRepository;
import com.okli.request_service.repository.ProductMaterialRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class ProductMaterialService {
    private final ProductMaterialRepository productMaterialRepository;
    private final OrderCounterpartyRepository orderCounterpartyRepository;
    private final ProductClient productClient;
    private final ProductEventProducer productEventProducer;
    private final ProductMaterialMapper productMaterialMapper;

    public ProductMaterialService(ProductMaterialRepository productMaterialRepository, OrderCounterpartyRepository orderCounterpartyRepository, ProductClient productClient, ProductEventProducer productEventProducer, ProductMaterialMapper productMaterialMapper) {
        this.productMaterialRepository = productMaterialRepository;
        this.orderCounterpartyRepository = orderCounterpartyRepository;
        this.productClient = productClient;
        this.productEventProducer = productEventProducer;
        this.productMaterialMapper = productMaterialMapper;
    }

    public ProductMaterialAllResponseDto getProductMaterial(Long productMaterialId) {
        ProductMaterial productMaterial = productMaterialRepository.findById(productMaterialId).orElseThrow(() -> new NotFoundException("ProductMaterial not found by ID"));

        ProductClientDto productClientDto = productClient.getProductByProductMaterials(productMaterial.getIdProduct());

        BigDecimal price = productClientDto.retailPrice() != null ? productClientDto.retailPrice() : BigDecimal.ZERO;
        BigDecimal quantity = BigDecimal.valueOf(productMaterial.getQuantity() != null ? productMaterial.getQuantity() : 0);
        BigDecimal discount = productMaterial.getDiscount() != null ? productMaterial.getDiscount() : BigDecimal.ZERO;
        DiscountType type = productMaterial.getDiscountType();

        BigDecimal amount;
        BigDecimal total = price.multiply(quantity);
        if (type == null || discount.compareTo(BigDecimal.ZERO) == 0) {
            amount = total;
        } else if (type == DiscountType.PERCENT) {
            BigDecimal percent = discount.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
            amount = total.subtract(total.multiply(percent));
        } else { // AMOUNT
            amount = total.subtract(discount).max(BigDecimal.ZERO);
        }
        String discountTypeName = type != null ? type.name() : null;

        ProductMaterialAllResponseDto dto  =  productMaterialMapper.toProductMaterialDto(productClientDto, productMaterial, amount);

        return dto;
    }

    @AuditLog(action = "PRODUCT_ADDED", entity = "ORDER")
    public void createProductMaterial(Long orderId, ProductMaterialCreateDto dto) {

        OrderCounterparty orderCounterparty = orderCounterpartyRepository.findById(orderId).orElseThrow(() -> new NotFoundException("OrderCounterparty not found by ID"));

        ProductMaterial productMaterial = ProductMaterial.builder()
                .idProduct(dto.productId())
                .quantity(dto.quantity())
                .discountType(dto.type())
                .orderCounterparty(orderCounterparty)
                .build();


        if (dto.discount() == null) {
            productMaterial.setDiscount(BigDecimal.ZERO);
        } else {
            productMaterial.setDiscount(dto.discount());
        }

        productMaterialRepository.save(productMaterial);

//
//        productEventProducer.sendStockUpdate(
//                        dto.idProduct(),
//                        -dto.quantity()
//        );
    }

    /** Меняется количество и передаётся через кафку событие.
     *  Может измениться сам продукт и по этому кол-в старого продукта возвращается, а у заменяющиего уменьшается
     */
    @AuditLog(action = "PRODUCT_UPDATED", entity = "ORDER")
    public void updateProductMaterial(Long idProductMaterial, ProductMaterialUpdateDto dto) {

        ProductMaterial productMaterial = productMaterialRepository
                .findById(idProductMaterial)
                .orElseThrow(() -> new NotFoundException("ProductMaterial not found by ID"));


        DiscountType discountType = null;
        BigDecimal discountValue = BigDecimal.ZERO;

        Long oldProductId = productMaterial.getIdProduct();
        Integer oldQty = productMaterial.getQuantity();

        Integer newQty = dto.quantity() != null ? dto.quantity() : oldQty;
        Long newProductId = dto.productId() != null ? dto.productId() : oldProductId;

        if (newQty <= 0) throw new IllegalArgumentException("Количество должно быть > 0");


//        if (!oldProductId.equals(newProductId)) {
//            productEventProducer.sendStockUpdate(
//                    oldProductId, oldQty
//            );
//
//            productEventProducer.sendStockUpdate(
//                    newProductId, -newQty
//            );
//        } else {
//            int diff = newQty - oldQty;
//            if (diff != 0) {
//                productEventProducer.sendStockUpdate(
//                        newProductId, -diff
//                );
//            }
//        }
        productMaterial.setIdProduct(newProductId);
        // productMaterial.setQuantity(newQty);
        if (dto.quantity() != null) productMaterial.setQuantity(dto.quantity());

         if (dto.type() != null) {
            discountType = dto.type();
        }
         if (dto.discount() != null) {
            discountValue = dto.discount();
        }

        if(dto.productId() != null) {
           productMaterial.setIdProduct(dto.productId());
        }

        if (dto.type() != null) discountType = dto.type();
        if (dto.discount() != null) discountValue = dto.discount();

        if (discountType == DiscountType.PERCENT && discountValue.compareTo(BigDecimal.valueOf(100)) > 0) {
            throw new IllegalArgumentException("Процент скидки не может быть больше 100");
        }

        if(dto.discount() != null) {
            productMaterial.setDiscount(dto.discount());
        }


        if(dto.discount() != null) {
            productMaterial.setDiscount(dto.discount());
        }

        productMaterialRepository.save(productMaterial);

    }

    @AuditLog(action = "PRODUCT_REMOVED", entity = "ORDER")
    public void deleteProductMaterialUpdateDto(Long id) {
        ProductMaterial productMaterial = productMaterialRepository.findById(id).orElseThrow(() -> new NotFoundException("ProductMaterial not found by ID"));

//        productEventProducer.sendStockUpdate(
//                        productMaterial.getIdProduct(),
//                        productMaterial.getQuantity()
//        );


        productMaterialRepository.delete(productMaterial);
    }


}
