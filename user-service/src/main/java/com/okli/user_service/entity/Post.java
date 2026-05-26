package com.okli.user_service.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.okli.user_service.entity.enums.PostUser;
import jakarta.persistence.*;
import lombok.*;

import java.util.List;
@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "post")
public class Post {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    private PostUser name;

    @OneToMany(mappedBy = "post", cascade = CascadeType.PERSIST)
    @JsonIgnore
    private List<Employee> employees;
}
