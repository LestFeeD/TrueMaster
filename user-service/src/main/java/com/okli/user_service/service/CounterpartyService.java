package com.okli.user_service.service;

import com.okli.user_service.dto.CustomerClientDto;
import com.okli.user_service.dto.create.CounterpartyCreateDto;
import com.okli.user_service.dto.request.CounterpartyRequestDto;
import com.okli.user_service.dto.request.SupplierRequestDto;
import com.okli.user_service.dto.response.*;
import com.okli.user_service.dto.response.page_response.PageCounterpartyResponseDto;
import com.okli.user_service.dto.response.page_response.PageSupplierResponseDto;
import com.okli.user_service.dto.update.CounterpartyUpdateDto;
import com.okli.user_service.entity.*;
import com.okli.user_service.entity.enums.TypeCounterparty;
import com.okli.user_service.exceptions.NotFoundException;
import com.okli.user_service.mapper.CounterpartyMapper;
import com.okli.user_service.repository.CounterpartyRepository;
import com.okli.user_service.repository.TypeCounteragentRepository;
import com.okli.user_service.specification.CounterpartySpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

//TODO У контрагента(поставщик , клиент и тд по умолчанию айди 1 - клиент)
@Service
public class CounterpartyService {
    private final CounterpartyRepository counterpartyRepository;
    private final AddressService addressService;
    private final RequisiteService requisiteService;
    private final PassportService passportService;
    private final CounterpartyRequisiteService counterpartyRequisiteService;
    private final TypeCounteragentRepository typeCounteragentRepository;
    private final CounterpartyMapper counterpartyMapper;

    public CounterpartyService(CounterpartyRepository counterpartyRepository, AddressService addressService, RequisiteService requisiteService, PassportService passportService, CounterpartyRequisiteService counterpartyRequisiteService, TypeCounteragentRepository typeCounteragentRepository, CounterpartyMapper counterpartyMapper) {
        this.counterpartyRepository = counterpartyRepository;
        this.addressService = addressService;
        this.requisiteService = requisiteService;
        this.passportService = passportService;
        this.counterpartyRequisiteService = counterpartyRequisiteService;
        this.typeCounteragentRepository = typeCounteragentRepository;
        this.counterpartyMapper = counterpartyMapper;
    }

    /**
     *
     * Для фильтрации заказов
     * @return
     */
    public List<Long> getCounterpartyIdsByName(String namePart) {
        if (namePart == null || namePart.isBlank()) {
            return List.of();
        }
        return counterpartyRepository.findIdsByNameContainingIgnoreCase(namePart);
    }

    /**
     *
     * Метод который выводит скидку для заполнения начальных данных о скидке на работах или на товары использованные
     *
     */
    public DiscountCounterpartyResponseDto getDiscountCounterparty(Long id) {
        Counterparty counterparty = counterpartyRepository.findById(id).orElseThrow(() -> new NotFoundException("Counterparty not found by ID"));

        return counterpartyMapper.toDiscountDto(counterparty);
    }
    public CustomerClientDto getCustomerByOrder(Long orderId) {
        return counterpartyRepository.findCounterpartyByOrder(orderId);
    }

    /**
     *
     * @param requestDto
     *
     * Ищем поставщиков под айди 2
     *
     * @return
     */
    public PageSupplierResponseDto getSupplier(SupplierRequestDto requestDto) {
        Pageable pageable = PageRequest.of(requestDto.page(), requestDto.size(), Sort.by(Sort.Direction.fromString(requestDto.sortDirection()), requestDto.sortedField()));


        Specification<Counterparty> spec =
                CounterpartySpecification.supplierSpecification(
                        requestDto.name()
                );

        Page<Counterparty> page = counterpartyRepository.findAll(spec, pageable);

        List<SupplierResponseDto> content =
                page.getContent()
                        .stream()
                        .map(counterpartyMapper::toSupplierDto)
                        .toList();


        return new PageSupplierResponseDto(
                content,
                page.getNumber(),
                page.getSize(),
                page.getTotalPages(),
                page.getTotalElements()
        );

    }

    public Map<Long, CustomerClientDto> getCounterparty(List<Long> ids) {
        List<CustomerClientDto> counterparties =  counterpartyRepository.findCounterparties(ids);

        return counterparties.stream()
                .filter(c -> c.id() != null)
                .collect(Collectors.toMap(
                        CustomerClientDto::id,
                        Function.identity(),
                        (existing, replacement) -> existing
                ));
    }



    public PageCounterpartyResponseDto getListCounterparty(CounterpartyRequestDto requestDto) {
        Pageable pageable = PageRequest.of(requestDto.page(), requestDto.size(), Sort.by(Sort.Direction.fromString(requestDto.sortDirection()), requestDto.sortedField()));


        Specification<Counterparty> spec =
                CounterpartySpecification.counterpartySpecification(
                        requestDto.name(),
                        requestDto.contactNumber(),
                        requestDto.email(),
                        requestDto.nameTypeCounterparty(),
                        requestDto.nameTypeCounteragent()
                );


        Page<Counterparty> page = counterpartyRepository.findAll(spec, pageable);

        List<CounterpartyListResponseDto> content =
                page.getContent()
                        .stream()
                        .map(counterpartyMapper::toCounterpartyListDto)
                        .toList();


        return new PageCounterpartyResponseDto(
                content,
                page.getNumber(),
                page.getSize(),
                page.getTotalPages(),
                page.getTotalElements()
        );
    }

    @Transactional
    public CounterpartyResponseDto getCounterpartyById(Long id) {
        Counterparty counterparty = counterpartyRepository.findByIdWithDetails(id).orElseThrow(() -> new NotFoundException("Counterparty not found by ID"));
        return counterpartyMapper.toCounterpartyDto(counterparty);
    }


    @Transactional
    public void create(CounterpartyUpdateDto createDto) {

        if(counterpartyRepository.existsByName(createDto.name())) {
            throw new IllegalStateException("Counterparty already exists");
        }

        Address address = createDto.addressUpdateDto() != null
                ? addressService.create(createDto.addressUpdateDto())
                : null;

        TypeCounteragent typeCounteragent = createDto.typeCounteragentId() != null
                ? typeCounteragentRepository.findById(createDto.typeCounteragentId()).orElseThrow(() -> new NotFoundException("TypeCounteragent not found by ID"))
                : typeCounteragentRepository.findById(1L).orElseThrow();

        Counterparty counterparty = Counterparty.builder()
                .name(createDto.name())
                .contactNumber(createDto.contactNumber())
                .email(createDto.email())
                .webLink(createDto.webLink())
                .workDiscount(createDto.workDiscount())
                .goodDiscount(createDto.goodDiscount())
                .typeCounteragent(typeCounteragent)
                .address(address)
                .build();

        counterparty.setTypeCounterparty(
                createDto.typeCounterparty() != null
                        ? createDto.typeCounterparty()
                        : TypeCounterparty.INDIVIDUALS
        );

        counterparty =  counterpartyRepository.save(counterparty);

        if (createDto.requisiteUpdateDto() != null) {

            Requisite requisite = requisiteService
                    .create(createDto.requisiteUpdateDto(), counterparty.getId());

            if (createDto.passportUpdateDto() != null) {
                passportService.create(createDto.passportUpdateDto(), requisite);
            }

            if (createDto.counterpartyRequisiteUpdateDto() != null) {
                counterpartyRequisiteService
                        .create(createDto.counterpartyRequisiteUpdateDto(), requisite);
            }
        }
    }

    @Transactional
    public void update(CounterpartyUpdateDto updateDto, Long counterpartyId)  {
        Counterparty counterparty = counterpartyRepository.findById(counterpartyId).orElseThrow(() -> new NotFoundException("Counterparty not found by ID"));

        if(updateDto.name() != null && !updateDto.name().isEmpty()) {
            counterparty.setName(updateDto.name());
        }

        if(updateDto.contactNumber() != null) {
            counterparty.setContactNumber(updateDto.contactNumber());
        }

        if(updateDto.email() != null) {
            counterparty.setEmail(updateDto.email());
        }

        if(updateDto.webLink() != null) {
            counterparty.setWebLink(updateDto.webLink());
        }

        if(updateDto.workDiscount() != null) {
            counterparty.setWorkDiscount(updateDto.workDiscount());
        }

        if(updateDto.goodDiscount() != null) {
            counterparty.setGoodDiscount(updateDto.goodDiscount()
            );
        }

        if(updateDto.typeCounterparty() != null) {
            counterparty.setTypeCounterparty(updateDto.typeCounterparty());
        }

        if(updateDto.typeCounteragentId() != null) {
            TypeCounteragent typeCounteragent = typeCounteragentRepository.findById(updateDto.typeCounteragentId()).orElseThrow(() -> new NotFoundException("TypeCounteragent not found by ID"));
            counterparty.setTypeCounteragent(typeCounteragent);
        }

        if(updateDto.addressUpdateDto() != null) {
            addressService.update(updateDto.addressUpdateDto());
        }

        if(updateDto.requisiteUpdateDto() != null) {
            requisiteService.update(updateDto.requisiteUpdateDto(), counterparty.getRequisite().getId());
        }

        if (updateDto.passportUpdateDto() != null) {
            Requisite requisite = counterparty.getRequisite();
            Passport existingPassport = requisite.getPassport();
            if (existingPassport == null) {
                // Создаём новый паспорт
                passportService.create(updateDto.passportUpdateDto(), requisite);
            } else {
                // Обновляем существующий
                passportService.update(updateDto.passportUpdateDto(), existingPassport.getId());
            }
        }
        if (updateDto.counterpartyRequisiteUpdateDto() != null) {
            Requisite requisite = counterparty.getRequisite();
            CounterpartyRequisite existing = requisite.getCounterpartyRequisite();
            if (existing == null) {
                // Создаём новую запись юрлица (при переключении с физлица на юрлицо)
                counterpartyRequisiteService.create(updateDto.counterpartyRequisiteUpdateDto(), requisite);
            } else {
                // Обновляем существующую запись
                counterpartyRequisiteService.update(updateDto.counterpartyRequisiteUpdateDto(), existing.getId());
            }
        }

        counterpartyRepository.save(counterparty);

    }

    public void delete(Long id) {
        Counterparty counterparty = counterpartyRepository.findById(id).orElseThrow(() -> new NotFoundException("Counterparty not found by ID"));
        counterpartyRepository.delete(counterparty);
    }

}
