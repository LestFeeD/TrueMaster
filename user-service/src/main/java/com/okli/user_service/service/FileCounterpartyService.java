package com.okli.user_service.service;

import com.okli.user_service.entity.Counterparty;
import com.okli.user_service.entity.FileCounterparty;
import com.okli.user_service.entity.enums.StorageBucket;
import com.okli.user_service.exceptions.NotFoundException;
import com.okli.user_service.repository.CounterpartyRepository;
import com.okli.user_service.repository.FileCounterpartyRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileCounterpartyService {
    private final MinioFileStorageService minioFileStorageService;
    private final FileCounterpartyRepository fileCounterpartyRepository;
    private final CounterpartyRepository counterpartyRepository;

    public FileCounterpartyService(MinioFileStorageService minioFileStorageService, FileCounterpartyRepository fileCounterpartyRepository, CounterpartyRepository counterpartyRepository) {
        this.minioFileStorageService = minioFileStorageService;
        this.fileCounterpartyRepository = fileCounterpartyRepository;
        this.counterpartyRepository = counterpartyRepository;
    }

    public void create(MultipartFile multipartFile, Long id) {
        String fileName = minioFileStorageService.upload(multipartFile, StorageBucket.COUNTERPARTY);

        Counterparty counterparty = counterpartyRepository.findById(id).orElseThrow(()-> new NotFoundException("Counterparty not found by ID"));

        FileCounterparty fileCounterparty = FileCounterparty.builder()
                .linkFile(fileName)
                .counterparty(counterparty)
                .build();

        fileCounterpartyRepository.save(fileCounterparty);
    }

    public void delete(String fileName, Long id) {
        minioFileStorageService.delete(fileName, StorageBucket.COUNTERPARTY);

        FileCounterparty fileCounterparty = fileCounterpartyRepository.findById(id).orElseThrow(()-> new NotFoundException("FileCounterparty not found by ID"));
        fileCounterpartyRepository.delete(fileCounterparty);
    }

    }
