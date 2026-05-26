package com.okli.user_service.service;

import com.okli.user_service.dto.create.RequisiteCreateDto;
import com.okli.user_service.dto.update.RequisiteUpdateDto;
import com.okli.user_service.entity.Bank;
import com.okli.user_service.entity.City;
import com.okli.user_service.entity.Counterparty;
import com.okli.user_service.entity.Requisite;
import com.okli.user_service.exceptions.NotFoundException;
import com.okli.user_service.repository.CounterpartyRepository;
import com.okli.user_service.repository.RequisiteRepository;
import org.springframework.stereotype.Service;

@Service
public class RequisiteService {
    private final RequisiteRepository requisiteRepository;
    private final CityService cityService;
    private final BankService bankService;
    private final CounterpartyRepository counterpartyRepository;

    public RequisiteService(RequisiteRepository requisiteRepository, CityService cityService, BankService bankService, CounterpartyRepository counterpartyRepository) {
        this.requisiteRepository = requisiteRepository;
        this.cityService = cityService;
        this.bankService = bankService;
        this.counterpartyRepository = counterpartyRepository;
    }

    public Requisite create(RequisiteUpdateDto createDto, Long counterpartyId) {

        City city = createDto.nameCity() != null
                ? cityService.findOrCreate(createDto.nameCity())
                : null;

        Bank bank = createDto.nameBank() != null
                ? bankService.create(createDto.nameBank())
                : null;

        Counterparty counterparty = counterpartyRepository.findById(counterpartyId).orElseThrow(()-> new NotFoundException("Counterparty not found by ID"));


        Requisite requisite = Requisite.builder()
                .city(city)
                .inn(createDto.inn())
                .bank(bank)
                .bic(createDto.bic())
                .paymentAccount(createDto.paymentAccount())
                .correspondentAccount(createDto.correspondentAccount())
                .counterparty(counterparty)
                .build();

     requisite  = requisiteRepository.save(requisite);
     return requisite;
    }

    public Requisite update(RequisiteUpdateDto updateDto, Long requisiteId) {

        Requisite requisite = requisiteRepository.findById(requisiteId).orElseThrow(()-> new NotFoundException("Requisite not found by ID"));

        City city = updateDto.nameCity() != null
                ? cityService.findOrCreate(updateDto.nameCity())
                : null;

        if (updateDto.nameBank() != null && !updateDto.nameBank().isBlank()) {
            Bank bank = requisite.getBank();
            if (bank == null) {
                // Создаём новый банк
                bank = bankService.create(updateDto.nameBank());
                requisite.setBank(bank);
            } else {
                // Обновляем существующий банк
                bankService.update(updateDto.nameBank(), bank.getId(), requisite.getId());
            }
        }
        if(updateDto.inn() != null) {
            requisite.setInn(updateDto.inn());
        }

        if(updateDto.bic() != null) {
            requisite.setBic(updateDto.bic());
        }

        if(updateDto.paymentAccount() != null) {
            requisite.setPaymentAccount(updateDto.paymentAccount());
        }

        if(updateDto.correspondentAccount() != null) {
            requisite.setCorrespondentAccount(updateDto.correspondentAccount());
        }

        if(updateDto.nameCity() != null) {
            requisite.setCity(city);
        }


        requisiteRepository.save(requisite);
        return requisite;
    }
}
