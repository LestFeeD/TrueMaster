package com.okli.user_service.service;

import com.okli.user_service.dto.create.CounterpartyRequisiteCreateDto;
import com.okli.user_service.dto.update.CounterpartyRequisiteUpdateDto;
import com.okli.user_service.dto.update.CounterpartyUpdateDto;
import com.okli.user_service.entity.Address;
import com.okli.user_service.entity.CounterpartyRequisite;
import com.okli.user_service.entity.Requisite;
import com.okli.user_service.exceptions.BadRequestException;
import com.okli.user_service.exceptions.NotFoundException;
import com.okli.user_service.repository.CounterpartyRequisiteRepository;
import com.okli.user_service.validation.ValidationErrors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.BindingResult;

@Service
public class CounterpartyRequisiteService {
    private final CounterpartyRequisiteRepository counterpartyRequisiteRepository;
    private final AddressService addressService;

    public CounterpartyRequisiteService(CounterpartyRequisiteRepository counterpartyRequisiteRepository, AddressService addressService) {
        this.counterpartyRequisiteRepository = counterpartyRequisiteRepository;
        this.addressService = addressService;
    }

    @Transactional
    public void create(CounterpartyRequisiteUpdateDto createDto, Requisite requisite) {

        Address address = addressService.create(createDto.addressUpdateDto());

        CounterpartyRequisite counterpartyRequisite = CounterpartyRequisite.builder()
                .requisite(requisite)
                .address(address)
                .legalName(createDto.legalName())
                .surname(createDto.surname())
                .name(createDto.name())
                .patronymic(createDto.patronymic())
                .actingBasis(createDto.actingBasis())
                .ogrn(createDto.ogrn())
                .kpp(createDto.kpp())
                .okpo(createDto.okpo())
                .build();

        counterpartyRequisiteRepository.save(counterpartyRequisite);
    }

    @Transactional
    public void update(CounterpartyRequisiteUpdateDto updateDto, Long id) {

        CounterpartyRequisite counterpartyRequisite = counterpartyRequisiteRepository.findById(id).orElseThrow(() -> new NotFoundException("CounterpartyRequisite not found by ID"));

        if(updateDto.legalName() != null) {
            counterpartyRequisite.setLegalName(updateDto.legalName());
        }

        if(updateDto.surname() != null) {
            counterpartyRequisite.setSurname(updateDto.surname());
        }

        if(updateDto.name() != null) {
            counterpartyRequisite.setName(updateDto.name());
        }

        if(updateDto.patronymic() != null) {
            counterpartyRequisite.setPatronymic(updateDto.patronymic());
        }

        if(updateDto.actingBasis() != null) {
            counterpartyRequisite.setActingBasis(updateDto.actingBasis());
        }

        if(updateDto.ogrn() != null) {
            counterpartyRequisite.setOgrn(updateDto.ogrn());
        }

        if(updateDto.kpp() != null) {
            counterpartyRequisite.setKpp(updateDto.kpp());
        }
        if(updateDto.okpo() != null) {
            counterpartyRequisite.setOkpo(updateDto.okpo());
        }

        if(updateDto.addressUpdateDto() != null) {
            addressService.update(updateDto.addressUpdateDto());
        }

        counterpartyRequisiteRepository.save(counterpartyRequisite);


    }
}
