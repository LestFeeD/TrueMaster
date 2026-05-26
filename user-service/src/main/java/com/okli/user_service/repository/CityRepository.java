package com.okli.user_service.repository;

import com.okli.user_service.entity.City;
import com.okli.user_service.entity.Employee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface CityRepository extends JpaRepository<City, Long>, JpaSpecificationExecutor<City> {

    Optional<City> findByNameIgnoreCase(String name);

}
