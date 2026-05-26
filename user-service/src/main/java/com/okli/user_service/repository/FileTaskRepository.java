package com.okli.user_service.repository;

import com.okli.user_service.entity.FileTask;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FileTaskRepository  extends JpaRepository<FileTask, Long> {
}
