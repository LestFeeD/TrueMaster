package com.okli.user_service.service;

import com.okli.user_service.entity.Counterparty;
import com.okli.user_service.entity.FileCounterparty;
import com.okli.user_service.entity.FileTask;
import com.okli.user_service.entity.Task;
import com.okli.user_service.entity.enums.StorageBucket;
import com.okli.user_service.exceptions.NotFoundException;
import com.okli.user_service.repository.FileTaskRepository;
import com.okli.user_service.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileTaskService {
    private final FileTaskRepository fileTaskRepository;
    private final TaskRepository taskRepository;
    private final MinioFileStorageService minioFileStorageService;

    public FileTaskService(FileTaskRepository fileTaskRepository, TaskRepository taskRepository, MinioFileStorageService minioFileStorageService) {
        this.fileTaskRepository = fileTaskRepository;
        this.taskRepository = taskRepository;
        this.minioFileStorageService = minioFileStorageService;
    }

    public void create(MultipartFile multipartFile, Long id) {
        String fileName = minioFileStorageService.upload(multipartFile, StorageBucket.TASK);

        Task task = taskRepository.findById(id).orElseThrow(()-> new NotFoundException("Task not found by ID"));

        FileTask fileTask = FileTask.builder()
                .linkFile(fileName)
                .task(task)
                .build();

        fileTaskRepository.save(fileTask);
    }

    public void delete(String fileName, Long id) {
        minioFileStorageService.delete(fileName, StorageBucket.TASK);

        FileTask fileTask = fileTaskRepository.findById(id).orElseThrow(()-> new NotFoundException("FileTask not found by ID"));
        fileTaskRepository.delete(fileTask);
    }
}
