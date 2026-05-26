package com.okli.user_service.entity;

import jakarta.persistence.Embeddable;
import lombok.Getter;
import lombok.Setter;

import java.io.Serializable;
import java.util.Objects;

@Setter
@Getter
@Embeddable
public class PassportAddressId  implements Serializable {

    private Long passportId;
    private Long addressId;

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        PassportAddressId that = (PassportAddressId) o;
        return Objects.equals(passportId, that.passportId) && Objects.equals(addressId, that.addressId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(passportId, addressId);
    }
}
