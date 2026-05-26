package com.okli.request_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Builder
@Getter
@Setter
@Entity
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "work_template")
public class WorkTemplate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_direction_work", nullable = false)
    private DirectionWork directionWork;

    @Column(precision = 12, scale = 2, nullable = false)
    private BigDecimal basePrice;
}
