package com.okli.user_service.controller;

import com.okli.user_service.dto.create.ContractCreateDto;
import com.okli.user_service.dto.response.ContractResponseDto;
import com.okli.user_service.dto.response.CounterpartyResponseDto;
import com.okli.user_service.dto.response.StateAgreementResponseDto;
import com.okli.user_service.dto.update.ContractUpdateDto;
import com.okli.user_service.service.ContractService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class ContractController {

    public final ContractService contractService;

    public ContractController(ContractService contractService) {
        this.contractService = contractService;
    }

    @GetMapping("/state-agreements")
    public ResponseEntity<List<StateAgreementResponseDto>> getStateAgreement()  {

        List<StateAgreementResponseDto> stateAgreements =  contractService.getStateAgreements();
        return ResponseEntity.ok(stateAgreements);
    }

    @GetMapping("/counterparty/contract/{counterpartyId}")
    public ResponseEntity<List<ContractResponseDto>> getContractById(@PathVariable("counterpartyId") Long counterpartyId)  {

        List<ContractResponseDto> contracts =  contractService.getContracts(counterpartyId);
        return ResponseEntity.ok(contracts);
    }

    @GetMapping("/contract/{contractId}")
    public ResponseEntity<ContractResponseDto> getContract(@PathVariable("contractId") Long contractId)  {

        ContractResponseDto contract =  contractService.getContract(contractId);
        return ResponseEntity.ok(contract);
    }

    @PostMapping("/contract")
    public ResponseEntity<Void> create(@RequestBody ContractCreateDto requestDto) {

        contractService.create( requestDto);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/contract/{contractId}")
    public ResponseEntity<Void> update( @PathVariable("contractId") Long contractId, @RequestBody ContractUpdateDto requestDto) {

        contractService.update(contractId, requestDto);

        return ResponseEntity.ok().build();
    }
}
