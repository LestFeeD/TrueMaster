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
@Table(name = "task")
public class Task {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 130, nullable = false)
    private String name;

    @Column(nullable = false)
    private LocalDate date;

    private String comment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_status_task", nullable = false)
    private StatusTask statusTask;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_priority_task", nullable = false)
    private PriorityTask priorityTask;

    @Column(name = "id_order", nullable = false)
    private Long orderId;

    private LocalDate createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_responsible_employee")
    private Employee responsibleEmployee;

    @ManyToMany
    @JoinTable(
            name = "task_employees",
            joinColumns = @JoinColumn(name = "id_task"),
            inverseJoinColumns = @JoinColumn(name = "id_employee")
    )
    private List<Employee> employees;

    @OneToMany(mappedBy = "task", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private List<FileTask> fileTasks;
}
