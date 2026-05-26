package com.okli.user_service.repository;

import com.okli.user_service.entity.Address;
import com.okli.user_service.entity.City;
import com.okli.user_service.entity.Counterparty;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AddressRepository  extends JpaRepository<Address, Long> {

    Optional<Address> findByCityAndStreetAndHome(
            City city,
            String street,
            String home
    );

}
