package com.okli.request_service.entity;

import com.okli.request_service.entity.compound_key.IdEmployeeOrder;
import com.okli.request_service.entity.compound_key.IdEmployeeWork;
import jakarta.persistence.*;
import lombok.*;

@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "employee_order")
public class EmployeeOrder {

    @EmbeddedId
    private IdEmployeeOrder id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("idOrder")
    @JoinColumn(name = "id_order", nullable = false)
    private OrderCounterparty orderCounterparty;
}
