package com.okli.request_service.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.*;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "order_counterparty")
public class OrderCounterparty {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "number_order", nullable = false, unique = true, length = 20)
    private String numberOrder;

    @Column(name = "id_counterparty", nullable = false)
    private Long counterpartyId;

    private LocalDate dateOrder;


    @Column(name = "id_address")
    private Long addressId;

    private String orderDescription;


    private String reasonOrder;

    private String productCondition;

    private String note;


    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_type_order")
    private TypeOrder typeOrder;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_status")
    private StatusOrder statusOrder;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "orderCounterparty", cascade = {CascadeType.PERSIST, CascadeType.REMOVE}, orphanRemoval = true)
    @JsonIgnore
    private List<Payment> payments;

    @OneToMany(mappedBy = "orderCounterparty", cascade = {CascadeType.PERSIST, CascadeType.REMOVE}, orphanRemoval = true)
    @JsonIgnore
    private List<Work> works;

    @OneToMany(mappedBy = "orderCounterparty", cascade = {CascadeType.PERSIST, CascadeType.REMOVE}, orphanRemoval = true)
    @JsonIgnore
    private List<FileOrder> fileOrders;

    @OneToMany(mappedBy = "orderCounterparty", cascade = {CascadeType.PERSIST, CascadeType.REMOVE}, orphanRemoval = true)
    @JsonIgnore
    private List<ProductMaterial> productMaterials;

    @OneToMany(mappedBy = "orderCounterparty", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    private List<ModelOrder> modelOrders;

    @OneToMany(mappedBy = "orderCounterparty", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    private List<MarkOrder> markOrders;


    @OneToMany(mappedBy = "orderCounterparty", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    private List<EmployeeOrder> employeeOrders;

}
