package com.okli.user_service.repository;

import com.okli.user_service.entity.FileContract;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FileContractRepository extends JpaRepository<FileContract, Long> {
}
