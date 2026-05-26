package com.okli.warehouse_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Builder
@Getter
@Setter
@Entity
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "supply_payment")
public class SupplyPayment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "id_payment_method", nullable = false)
    private Long paymentMethodId;

    @Column(precision = 12, scale = 2, nullable = false)
    private BigDecimal amount;

    private String comment;

    @Column(name = "date_payment", nullable = false)
    private LocalDate datePayment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_supply_entry", nullable = false)
    private SupplyEntry supplyEntry;
}
