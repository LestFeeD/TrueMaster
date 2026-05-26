package com.okli.request_service.entity;

import com.okli.request_service.entity.compound_key.IdMarkOrder;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "mark_order")
public class MarkOrder {

    @EmbeddedId
    private IdMarkOrder idMarkOrder;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("idMark")
    @JoinColumn(name = "id_mark", nullable = false)
    private Mark mark;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("idOrder")
    @JoinColumn(name = "id_order", nullable = false)
    private OrderCounterparty orderCounterparty;

    private LocalDate lastDay;
}
