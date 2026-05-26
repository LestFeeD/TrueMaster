package com.okli.user_service.service;

import com.okli.user_service.entity.Bank;
import com.okli.user_service.entity.City;
import com.okli.user_service.entity.Requisite;
import com.okli.user_service.exceptions.NotFoundException;
import com.okli.user_service.repository.BankRepository;
import com.okli.user_service.repository.RequisiteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BankService {

    public final BankRepository bankRepository;
    private final RequisiteRepository requisiteRepository;

    public BankService(BankRepository bankRepository, RequisiteRepository requisiteRepository) {
        this.bankRepository = bankRepository;
        this.requisiteRepository = requisiteRepository;
    }

    @Transactional
    public Bank create(String name) {

        return bankRepository.findByNameIgnoreCase(name)
                .orElseGet(() -> {

                    Bank bank = new Bank();
                    bank.setName(name);

                    return bankRepository.save(bank);
                });
    }

    @Transactional
    public void update(String name, Long id, Long requisiteId) {
        if (name == null) {
            return;
        }

        Bank bank = bankRepository.findById(id).orElseThrow(() -> new NotFoundException("Bank not found by ID"));
        Requisite requisite = requisiteRepository.findById(requisiteId).orElseThrow(() -> new NotFoundException("Requisite not found by ID"));

        if (name.isEmpty()) {
            bankRepository.delete(bank);
            requisite.setBank(null);
            return;
        }

        Bank targetBank = bankRepository.findByNameIgnoreCase(name)
                .orElseGet(() -> {
                    Bank newBank = new Bank();
                    newBank.setName(name);
                    return bankRepository.save(newBank);
                });

        requisite.setBank(targetBank);
    }


}
