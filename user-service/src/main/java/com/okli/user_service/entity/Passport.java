package com.okli.user_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.util.List;

@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "passport")
public class Passport {

    @Id
    private Long id; // PK = FK на requisite.id

    @OneToOne(fetch = FetchType.LAZY)
    @MapsId
    @JoinColumn(name = "id")
    private Requisite requisite;

    private String series;
    private String number;

    private LocalDate dateIssue;
    private String unitCode;

    private String issuedWhom;

    private LocalDate dateBirth;

    @OneToMany(mappedBy = "passport", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private List<PassportAddress> passportAddresses;
}
