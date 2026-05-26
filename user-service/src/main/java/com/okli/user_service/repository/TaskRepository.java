package com.okli.user_service.repository;

import com.okli.user_service.entity.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TaskRepository extends JpaRepository<Task, Long>, JpaSpecificationExecutor<Task> {
    @Query("SELECT COUNT(t) FROM Task t")
    long countTotal();

    @Query("SELECT COUNT(t) FROM Task t WHERE t.statusTask.name = :statusName")
    long countByStatusName(@Param("statusName") String statusName);
}
