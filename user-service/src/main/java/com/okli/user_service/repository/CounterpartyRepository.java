package com.okli.user_service.repository;

import com.okli.user_service.dto.CustomerClientDto;
import com.okli.user_service.dto.response.CounterpartyClientDto;
import com.okli.user_service.entity.Counterparty;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CounterpartyRepository extends JpaRepository<Counterparty, Long>, JpaSpecificationExecutor<Counterparty> {

    @Query("SELECT c.id FROM Counterparty c WHERE LOWER(c.name) LIKE LOWER(CONCAT('%', :namePart, '%'))")
    List<Long> findIdsByNameContainingIgnoreCase(@Param("namePart") String namePart);


    @Query("SELECT c FROM Counterparty c " +
            "LEFT JOIN FETCH c.address a " +
            "LEFT JOIN FETCH a.city " +
            "LEFT JOIN FETCH c.typeCounteragent " +
            "LEFT JOIN FETCH c.requisite r " +
            "LEFT JOIN FETCH r.bank " +
            "LEFT JOIN FETCH r.city " +
            "LEFT JOIN FETCH r.passport p " +
            "LEFT JOIN FETCH p.passportAddresses pa " +
            "LEFT JOIN FETCH pa.address pa_addr " +
            "LEFT JOIN FETCH pa_addr.city " +
            "LEFT JOIN FETCH r.counterpartyRequisite cr " +
            "LEFT JOIN FETCH cr.address ca " +
            "LEFT JOIN FETCH ca.city " +
            "WHERE c.id = :id")
    Optional<Counterparty> findByIdWithDetails(@Param("id") Long id);

    ///customer/by-order/{orderId}
    @Query(
            value = """
            SELECT e.id AS id,
                   e.name AS name,
                   e.contact_number AS phoneClient,
                    e.work_discount AS workDiscount,
                    e.good_discount AS goodDiscount
            FROM counterparty e
            JOIN order_counterparty eo ON e.id = eo.id_counterparty
            WHERE eo.id = :orderId
            """,
            nativeQuery = true
    )
    CustomerClientDto findCounterpartyByOrder(@Param("orderId") Long orderId);

    @Query(
            value = """
            SELECT e.id as id,
                   e.name AS client,
                    e.contact_number AS phoneClient,
                    e.good_discount AS goodDiscount,
                    e.work_discount AS workDiscount
            FROM counterparty e
            WHERE e.id IN :ids
            """,
            nativeQuery = true
    )
    List<CustomerClientDto> findCounterparties(@Param("ids") List<Long> counterpartyIds);

    @Query(
            value = """
            SELECT e.id as id,
                   e.name AS name
            FROM counterparty e
            WHERE e.id = :counterpartyId
            """,
            nativeQuery = true
    )
    CounterpartyClientDto findCounterparty(@Param("counterpartyId") Long counterpartyId);


    boolean existsByName(String name);

}
