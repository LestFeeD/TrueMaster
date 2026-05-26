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
@Table(name = "city")
public class City {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 30, nullable = false)
    private String name;

    @OneToMany(mappedBy = "city", cascade = CascadeType.PERSIST)
    @JsonIgnore
    private List<Address> addresses;

    @OneToMany(mappedBy = "city", cascade = CascadeType.PERSIST)
    @JsonIgnore
    private List<Requisite> requisites;
}
