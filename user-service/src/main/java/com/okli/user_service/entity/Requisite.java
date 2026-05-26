package com.okli.user_service.entity;

import jakarta.persistence.*;
import lombok.*;

@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "requisite")
public class Requisite {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String inn;

    private String bic;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_bank")
    private Bank bank;

    private String paymentAccount;

    private String correspondentAccount;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_city")
    private City city;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_counterparty", nullable = false, unique = true)
    private Counterparty counterparty;

    @OneToOne(mappedBy = "requisite",
            cascade = CascadeType.REMOVE,
            fetch = FetchType.LAZY,
            orphanRemoval = true)
    private Passport passport;

    @OneToOne(mappedBy = "requisite",
            cascade = CascadeType.REMOVE,
            fetch = FetchType.LAZY,
            orphanRemoval = true)
    private CounterpartyRequisite counterpartyRequisite;


}
