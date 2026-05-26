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
@Table(name = "file_counterparty")
public class FileCounterparty {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String linkFile;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_counterparty", nullable = false)
    private Counterparty counterparty;

}
