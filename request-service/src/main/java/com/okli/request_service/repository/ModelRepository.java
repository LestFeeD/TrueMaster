package com.okli.request_service.repository;

import com.okli.request_service.entity.Model;
import com.okli.request_service.entity.ModelOrder;
import com.okli.request_service.entity.OrderCounterparty;
import com.okli.request_service.entity.TypeOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface ModelRepository extends JpaRepository<Model, Long>, JpaSpecificationExecutor<Model> {
}
