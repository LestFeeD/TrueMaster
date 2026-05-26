package com.okli.user_service.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.okli.user_service.entity.enums.TypeCounterparty;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.List;

@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "counterparty")
public class Counterparty {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 150, nullable = false)
    private String name;

    @Column(length = 15)
    private String contactNumber;

    @Column(length = 100)
    private String email;

    private String webLink;

    private BigDecimal workDiscount;

    private BigDecimal goodDiscount;

    private Short myOrganization;


    @Enumerated(EnumType.STRING)
    @Column(name = "counterparty_type")
    private TypeCounterparty typeCounterparty;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_type_counteragent")
    private TypeCounteragent typeCounteragent;

    @OneToOne(fetch = FetchType.LAZY, cascade = CascadeType.REMOVE, orphanRemoval = true)
    @JoinColumn(name = "id_address")
    private Address address;

    @OneToMany(mappedBy = "counterparty", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private List<FileCounterparty> files;

    @OneToMany(mappedBy = "counterparty", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private List<Contract> contracts;

    @OneToOne(mappedBy = "counterparty", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private Requisite requisite;

}
