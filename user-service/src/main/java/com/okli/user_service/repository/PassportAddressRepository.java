package com.okli.user_service.repository;

import com.okli.user_service.entity.PassportAddress;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PassportAddressRepository extends JpaRepository<PassportAddress, Long> {
}
