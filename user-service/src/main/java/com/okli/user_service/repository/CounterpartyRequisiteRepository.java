package com.okli.user_service.repository;

import com.okli.user_service.entity.CounterpartyRequisite;
import org.springframework.data.jpa.repository.JpaRepository;


public interface CounterpartyRequisiteRepository extends JpaRepository<CounterpartyRequisite, Long> {
    boolean existsByAddressId(Long addressId);

}
