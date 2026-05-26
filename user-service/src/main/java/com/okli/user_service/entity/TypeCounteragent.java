package com.okli.user_service.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.util.List;

@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "type_counteragent")
public class TypeCounteragent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 60, nullable = false)
    private String name;

    @OneToMany(mappedBy = "typeCounteragent", cascade = CascadeType.PERSIST)
    @JsonIgnore
    private List<Counterparty> counterparties;
}
