package com.okli.user_service.service;

import com.okli.user_service.entity.Contract;
import com.okli.user_service.entity.Counterparty;
import com.okli.user_service.entity.FileContract;
import com.okli.user_service.entity.FileCounterparty;
import com.okli.user_service.entity.enums.StorageBucket;
import com.okli.user_service.exceptions.NotFoundException;
import com.okli.user_service.repository.ContractRepository;
import com.okli.user_service.repository.FileContractRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileContractService {
    private final MinioFileStorageService minioFileStorageService;
    private final FileContractRepository fileContractRepository;
    private final ContractRepository contractRepository;

    public FileContractService(MinioFileStorageService minioFileStorageService, FileContractRepository fileContractRepository, ContractRepository contractRepository) {
        this.minioFileStorageService = minioFileStorageService;
        this.fileContractRepository = fileContractRepository;
        this.contractRepository = contractRepository;
    }

    public void create(MultipartFile multipartFile, Long id) {
        String fileName = minioFileStorageService.upload(multipartFile, StorageBucket.DOCUMENT);

        Contract contract = contractRepository.findById(id).orElseThrow(()-> new NotFoundException("Contract not found by ID"));

        FileContract fileContract = FileContract.builder()
                .linkFile(fileName)
                .contract(contract)
                .build();

        fileContractRepository.save(fileContract);
    }

    public void delete(String fileName, Long id) {
        minioFileStorageService.delete(fileName, StorageBucket.DOCUMENT);

        FileContract fileContract = fileContractRepository.findById(id).orElseThrow(()-> new NotFoundException("FileContract not found by ID"));
        fileContractRepository.delete(fileContract);
    }
}
