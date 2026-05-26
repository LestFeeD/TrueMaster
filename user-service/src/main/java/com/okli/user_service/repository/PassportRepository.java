package com.okli.user_service.repository;

import com.okli.user_service.entity.Passport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PassportRepository  extends JpaRepository<Passport, Long> {
    @Query("SELECT CASE WHEN COUNT(pa) > 0 THEN true ELSE false END " +
            "FROM Passport p JOIN p.passportAddresses pa " +
            "WHERE pa.address.id = :addressId")
    boolean existsByAddressId(@Param("addressId") Long addressId);
}
