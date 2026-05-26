package com.okli.warehouse_service.service;

import com.okli.warehouse_service.properties.MinioProperties;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import io.minio.RemoveObjectArgs;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@Service
public class MinioFileStorageService {

    private final MinioClient minioClient;
    private final MinioProperties properties;

    public MinioFileStorageService(MinioClient minioClient, MinioProperties properties) {
        this.minioClient = minioClient;
        this.properties = properties;
    }

    public String upload(MultipartFile file) {

        try {
            String fileName = UUID.randomUUID() + "_" + file.getOriginalFilename();

            minioClient.putObject(
                    PutObjectArgs.builder()
                            .bucket(properties.getBucket())
                            .object(fileName)
                            .stream(file.getInputStream(), file.getSize(), -1)
                            .contentType(file.getContentType())
                            .build()
            );

            return properties.getUrl() + "/" + properties.getBucket() + "/" + fileName;

        } catch (Exception e) {
            throw new RuntimeException("Ошибка загрузки в MinIO", e);
        }
    }

    public void delete(String fileUrl) {

        try {
            String fileName = fileUrl.substring(fileUrl.lastIndexOf("/") + 1);

            minioClient.removeObject(
                    RemoveObjectArgs.builder()
                            .bucket(properties.getBucket())
                            .object(fileName)
                            .build()
            );

        } catch (Exception e) {
            throw new RuntimeException("Ошибка удаления файла", e);
        }
    }
}
