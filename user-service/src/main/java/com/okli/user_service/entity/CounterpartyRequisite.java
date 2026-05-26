package com.okli.user_service.entity;

import jakarta.persistence.*;
import lombok.*;

@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "counterparty_requisite")
public class CounterpartyRequisite {

    @Id
    @Column(name = "id_counterparty_requisite")
    private Long id; // PK = FK на requisite.id

    @OneToOne(fetch = FetchType.LAZY)
    @MapsId
    @JoinColumn(name = "id_counterparty_requisite")
    private Requisite requisite;

    @Column(length = 150)
    private String legalName;

    @Column(length = 30)
    private String surname;
    @Column(length = 30)
    private String name;
    @Column(length = 30)
    private String patronymic;

    private String actingBasis;

    private String ogrn;
    private String kpp;
    private String okpo;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_address", unique = true)
    private Address address;
}
