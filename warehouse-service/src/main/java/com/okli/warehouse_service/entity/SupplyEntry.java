package com.okli.warehouse_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Builder
@Getter
@Setter
@Entity
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "supply_entry")
public class SupplyEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "invoice_number", nullable = false, unique = true)
    private String invoiceNumber;

    @Column(name = "date_supplies", nullable = false)
    private LocalDate dateSupplies;

    @Column(name = "id_counterparty", nullable = false)
    private Long counterpartyId;

    @Column(name = "transport_exploits", precision = 12, scale = 2)
    private BigDecimal transportExploits;

    private String comment;


    @OneToMany(mappedBy = "supplyEntry", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Supply> supplies = new ArrayList<>();
}
