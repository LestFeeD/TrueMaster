package com.okli.user_service.repository;

import com.okli.user_service.entity.Bank;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BankRepository  extends JpaRepository<Bank, Long> {

    Optional<Bank> findByNameIgnoreCase(String name);

}
