package com.okli.user_service.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import lombok.Builder;


import java.time.LocalDate;
import java.util.List;

@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "contract")
public class Contract {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 150, nullable = false)
    private String name;

    @Column(length = 20, nullable = false)
    private String number;

    @Column(nullable = false)
    private LocalDate startDate;

    private LocalDate endDate;

    private String comment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_state_agreement")
    private StateAgreement stateAgreement;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_counterparty")
    private Counterparty counterparty;


}
