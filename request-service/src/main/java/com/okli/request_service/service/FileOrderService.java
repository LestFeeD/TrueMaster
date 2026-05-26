package com.okli.request_service.service;

import com.okli.request_service.entity.FileOrder;
import com.okli.request_service.entity.OrderCounterparty;
import com.okli.request_service.exceptions.NotFoundException;
import com.okli.request_service.repository.FileOrderRepository;
import com.okli.request_service.repository.OrderCounterpartyRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileOrderService {

    private final FileOrderRepository fileOrderRepository;
    private final OrderCounterpartyRepository orderCounterpartyRepository;
    private final MinioFileStorageService minioFileStorageService;

    public FileOrderService(FileOrderRepository fileOrderRepository, OrderCounterpartyRepository orderCounterpartyRepository, MinioFileStorageService minioFileStorageService) {
        this.fileOrderRepository = fileOrderRepository;
        this.orderCounterpartyRepository = orderCounterpartyRepository;
        this.minioFileStorageService = minioFileStorageService;
    }

    public void createFileOrder(Long orderId, MultipartFile multipartFile) {

        OrderCounterparty orderCounterparty = orderCounterpartyRepository.findById(orderId).orElseThrow(() -> new NotFoundException("OrderCounterparty not found by ID"));

        String nameFile = minioFileStorageService.upload(multipartFile);

        FileOrder fileOrder = FileOrder.builder()
                .linkFile(nameFile)
                .orderCounterparty(orderCounterparty)
                .build();

        fileOrderRepository.save(fileOrder);

    }

    public void deleteFileOrder(String fileName, Long fileOrderId) {
        minioFileStorageService.delete(fileName);

        FileOrder fileOrder = fileOrderRepository.findById(fileOrderId).orElseThrow(() -> new NotFoundException("FileOrder not found by ID"));

        fileOrderRepository.delete(fileOrder);

    }
}
