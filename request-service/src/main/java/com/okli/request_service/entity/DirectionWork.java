package com.okli.request_service.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.util.List;

@Builder
@Getter
@Setter
@Entity
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "direction_work")
public class DirectionWork {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 50, nullable = false)
    private String name;


    @OneToMany(mappedBy = "directionWork", cascade = CascadeType.PERSIST)
    @JsonIgnore
    private List<WorkTemplate> workTemplates;
}
