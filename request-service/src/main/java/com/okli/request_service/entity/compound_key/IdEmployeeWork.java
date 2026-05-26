package com.okli.request_service.entity.compound_key;

import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.io.Serializable;
import java.util.Objects;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class IdEmployeeWork implements Serializable {

    private Long idEmployee;

    private Long idWork;

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        IdEmployeeWork that = (IdEmployeeWork) o;
        return Objects.equals(idEmployee, that.idEmployee) && Objects.equals(idWork, that.idWork);
    }

    @Override
    public int hashCode() {
        return Objects.hash(idEmployee, idWork);
    }
}
