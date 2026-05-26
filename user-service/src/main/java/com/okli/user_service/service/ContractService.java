package com.okli.user_service.service;

import com.okli.user_service.dto.create.ContractCreateDto;
import com.okli.user_service.dto.response.ContractResponseDto;
import com.okli.user_service.dto.response.StateAgreementResponseDto;
import com.okli.user_service.dto.response.TypeCounteragentResponseDto;
import com.okli.user_service.dto.update.ContractUpdateDto;
import com.okli.user_service.entity.Contract;
import com.okli.user_service.entity.Counterparty;
import com.okli.user_service.entity.StateAgreement;
import com.okli.user_service.entity.TypeCounteragent;
import com.okli.user_service.entity.enums.StorageBucket;
import com.okli.user_service.exceptions.NotFoundException;
import com.okli.user_service.mapper.ContractMapper;
import com.okli.user_service.mapper.StateAgreementMapper;
import com.okli.user_service.repository.ContractRepository;
import com.okli.user_service.repository.CounterpartyRepository;
import com.okli.user_service.repository.StateAgreementRepository;
import org.springframework.stereotype.Service;

import java.util.List;


@Service
public class ContractService {
    private final ContractRepository contractRepository;
    private final ContractMapper contractMapper;
    private final StateAgreementRepository stateAgreementRepository;
    private final StateAgreementMapper stateAgreementMapper;
    private final MinioFileStorageService minioFileStorageService;
    private final CounterpartyRepository counterpartyRepository;


    public ContractService(ContractRepository contractRepository, ContractMapper contractMapper, StateAgreementRepository stateAgreementRepository, StateAgreementMapper stateAgreementMapper, MinioFileStorageService minioFileStorageService, CounterpartyRepository counterpartyRepository) {
        this.contractRepository = contractRepository;
        this.contractMapper = contractMapper;
        this.stateAgreementRepository = stateAgreementRepository;
        this.stateAgreementMapper = stateAgreementMapper;
        this.minioFileStorageService = minioFileStorageService;
        this.counterpartyRepository = counterpartyRepository;
    }

    public List<StateAgreementResponseDto> getStateAgreements() {
        List<StateAgreement> stateAgreements = stateAgreementRepository.findAll();

        List<StateAgreementResponseDto> dtos = stateAgreements.stream()
                .map(stateAgreementMapper::toStateAgreementDto)
                .toList();

        return dtos;
    }

    public List<ContractResponseDto> getContracts(Long id) {
        List<Contract> contracts = contractRepository.findByCounterparty_Id(id);

        List<ContractResponseDto> dtos = contracts.stream()
                .map(contractMapper::toContractDto)
                .toList();

        return dtos;
    }

    public ContractResponseDto getContract(Long id) {
        Contract contract = contractRepository.findById(id).orElseThrow(() -> new NotFoundException("Contract not found by ID"));

        return contractMapper.toContractDto(contract);
    }

    public void create(ContractCreateDto createDto) {
        StateAgreement stateAgreement = stateAgreementRepository.findById(createDto.stateAgreementId()).orElseThrow(() -> new NotFoundException("StateAgreement not found by ID"));
        Counterparty counterparty = counterpartyRepository.findById(createDto.counterpartyId()).orElseThrow(() -> new NotFoundException("Counterparty not found by ID"));

        Contract contract = Contract.builder()
                .name(createDto.name())
                .number(createDto.number())
                .startDate(createDto.startDate())
                .endDate(createDto.endDate())
                .comment(createDto.comment())
                .stateAgreement(stateAgreement)
                .counterparty(counterparty)
                .build();

        contractRepository.save(contract);

    }

    public void update(Long contractId, ContractUpdateDto updateDto) {

        Contract contract = contractRepository.findById(contractId).orElseThrow(() -> new NotFoundException("Contract not found by ID"));

        if(updateDto.stateAgreementId() != null) {
            StateAgreement stateAgreement = stateAgreementRepository.findById(updateDto.stateAgreementId()).orElseThrow(() -> new NotFoundException("StateAgreement not found by ID"));
            contract.setStateAgreement(stateAgreement);
        }

        if(updateDto.name() != null && !updateDto.name().isEmpty()) {
            contract.setName(updateDto.name());
        }

        if(updateDto.number() != null && !updateDto.number().isEmpty()) {
            contract.setNumber(updateDto.number());
        }

        if(updateDto.startDate() != null) {
            contract.setStartDate(updateDto.startDate());
        }

        if(updateDto.endDate() != null) {
            contract.setEndDate(updateDto.endDate());
        }

        if(updateDto.comment() != null) {
            contract.setComment(updateDto.comment());
        }


        contractRepository.save(contract);
    }
}
