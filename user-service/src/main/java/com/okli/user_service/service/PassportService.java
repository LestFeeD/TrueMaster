package com.okli.user_service.service;

import com.okli.user_service.dto.create.AddressCreateDto;
import com.okli.user_service.dto.create.PassportCreateDto;
import com.okli.user_service.dto.update.AddressUpdateDto;
import com.okli.user_service.dto.update.PassportUpdateDto;
import com.okli.user_service.entity.*;
import com.okli.user_service.exceptions.NotFoundException;
import com.okli.user_service.repository.PassportAddressRepository;
import com.okli.user_service.repository.PassportRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PassportService {

    private final PassportRepository passportRepository;
    private final AddressService addressService;
    private final PassportAddressRepository passportAddressRepository;

    public PassportService(PassportRepository passportRepository, AddressService addressService, PassportAddressRepository passportAddressRepository) {
        this.passportRepository = passportRepository;
        this.addressService = addressService;
        this.passportAddressRepository = passportAddressRepository;
    }

    @Transactional
    public void create(PassportUpdateDto createDto, Requisite requisite) {
        Passport passport = Passport.builder()
                .requisite(requisite)
                .series(createDto.series())
                .number(createDto.number())
                .dateIssue(createDto.dateIssue())
                .unitCode(createDto.unitCode())
                .issuedWhom(createDto.issuedWhom())
                .dateBirth(createDto.dateBirth())
                .build();

        passportRepository.save(passport);

        for (AddressUpdateDto addressDto : createDto.addressUpdateDto()) {
            Address address = addressService.create(addressDto);

            PassportAddress passportAddress = PassportAddress.builder()
                    .passport(passport)
                    .address(address)
                    .addressType(addressDto.addressType())
                    .build();

            PassportAddressId id = new PassportAddressId();
            id.setPassportId(passport.getId());
            id.setAddressId(address.getId());
            passportAddress.setId(id);


            passportAddressRepository.save(passportAddress);
        }

    }

    @Transactional
    public void update(PassportUpdateDto updateDto, Long id) {
        Passport passport = passportRepository.findById(id).orElseThrow(()-> new NotFoundException("Passport not found by ID"));

        if(updateDto.series() != null) {
            passport.setSeries(updateDto.series());
        }

        if(updateDto.number() != null) {
            passport.setNumber(updateDto.number());
        }

        if(updateDto.dateIssue() != null) {
            passport.setDateIssue(updateDto.dateIssue());
        }

        if(updateDto.unitCode() != null) {
            passport.setUnitCode(updateDto.unitCode());
        }


        if(updateDto.issuedWhom() != null) {
            passport.setIssuedWhom(updateDto.issuedWhom());
        }


        if(updateDto.dateBirth() != null) {
            passport.setDateBirth(updateDto.dateBirth());
        }


        if (updateDto.addressUpdateDto() != null) {
            for (AddressUpdateDto addressDto : updateDto.addressUpdateDto()) {
                if (addressDto.id() != null) {
                    addressService.update(addressDto);
                }
            }
        }

        passportRepository.save(passport);

    }

}
