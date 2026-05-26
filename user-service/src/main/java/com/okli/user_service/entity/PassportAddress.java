package com.okli.user_service.entity;

import com.okli.user_service.entity.enums.AddressType;
import jakarta.persistence.*;
import lombok.*;

@Setter
@Builder
@Entity
@Table(name = "passport_address")
@NoArgsConstructor
@AllArgsConstructor
@Getter
public class PassportAddress {

    @EmbeddedId
    private PassportAddressId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("passportId")
    @JoinColumn(name = "passport_id", nullable = false)
    private Passport passport;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("addressId")
    @JoinColumn(name = "address_id", nullable = false)
    private Address address;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AddressType addressType;
}
