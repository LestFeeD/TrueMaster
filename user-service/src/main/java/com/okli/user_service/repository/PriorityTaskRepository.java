package com.okli.user_service.repository;

import com.okli.user_service.entity.PriorityTask;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PriorityTaskRepository extends JpaRepository<PriorityTask, Long> {
}
