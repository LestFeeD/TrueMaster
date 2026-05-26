package com.okli.request_service.entity;

import com.okli.request_service.entity.compound_key.IdModelOrder;
import jakarta.persistence.*;
import lombok.*;

@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "model_order")
public class ModelOrder {

    @EmbeddedId
    private IdModelOrder idModelOrder;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("idModel")
    @JoinColumn(name = "id_model", nullable = false)
    private Model model;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("idOrder")
    @JoinColumn(name = "id_order", nullable = false)
    private OrderCounterparty orderCounterparty;

    @Column(length = 30)
    private String serialNumber;
}
