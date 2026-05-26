package com.okli.warehouse_service.service;

import com.okli.warehouse_service.client.CounterpartyClient;
import com.okli.warehouse_service.dto.create.SupplyCreateDto;
import com.okli.warehouse_service.dto.create.SupplyEntryCreateDto;
import com.okli.warehouse_service.dto.request.SupplyRequestDto;
import com.okli.warehouse_service.dto.response.CounterpartyClientDto;
import com.okli.warehouse_service.dto.response.SupplyListResponseDto;
import com.okli.warehouse_service.dto.response.SupplyResponseDto;
import com.okli.warehouse_service.dto.response.page_response.PageSupplyResponseDto;
import com.okli.warehouse_service.dto.update.SupplyEntryUpdateDto;
import com.okli.warehouse_service.entity.Product;
import com.okli.warehouse_service.entity.Supply;
import com.okli.warehouse_service.entity.SupplyEntry;
import com.okli.warehouse_service.exceptions.NotFoundException;
import com.okli.warehouse_service.mapper.SupplyMapper;
import com.okli.warehouse_service.repository.ProductRepository;
import com.okli.warehouse_service.repository.SupplyEntryRepository;
import com.okli.warehouse_service.repository.SupplyRepository;
import com.okli.warehouse_service.specification.SupplySpecification;
import jakarta.transaction.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Year;
import java.util.*;
import java.util.stream.Collectors;

//TODO: может внести оплаты так что мб сделать таблицу связывающию с историей оплаты для счёта
//TODO поработать с суммой в платежах типо +200 и -100 и тд там проблема в том если вообще - у меня
@Service
public class SupplyService {
    private final SupplyRepository supplyRepository;
    private final ProductRepository productRepository;
    private final CounterpartyClient client;
    private final SupplyMapper supplyMapper;
    private final SupplyEntryRepository supplyEntryRepository;
    private final PaymentService paymentService;

    public SupplyService(SupplyRepository supplyRepository, ProductRepository productRepository, CounterpartyClient client, SupplyMapper supplyMapper, SupplyEntryRepository supplyEntryRepository, PaymentService paymentService) {
        this.supplyRepository = supplyRepository;
        this.productRepository = productRepository;
        this.client = client;
        this.supplyMapper = supplyMapper;
        this.supplyEntryRepository = supplyEntryRepository;
        this.paymentService = paymentService;
    }

    public BigDecimal getSuppliesSum(LocalDate startDate, LocalDate endDate) {

        BigDecimal summed = supplyRepository.sumSupplyPaymentsBetweenDates( startDate,  endDate);

        return summed;
    }

    public List<SupplyResponseDto> getSupplies(Long id) {

        List<Supply> supplies = supplyRepository.findBySupplyEntryId(id);

        return supplies.stream()
                .map(supply -> {
                    BigDecimal sum = supply.getPurchasePrice();

                    return supplyMapper.toSupplyDto(supply, sum);
                })
                .toList();
    }

    public SupplyListResponseDto getSuppliesEntry(Long id) {

        SupplyEntry supplyEntry = supplyEntryRepository.findById(id).orElseThrow(()-> new NotFoundException("SupplyEntry not found by ID"));

        Map<Long, CounterpartyClientDto> counterpartyClientDto = client.getCounterpartyMapByIds(new ArrayList<>(Collections.singleton(supplyEntry.getCounterpartyId())));
        BigDecimal sum = getTotalAmount(supplyEntry);
        CounterpartyClientDto counterpartyDto = counterpartyClientDto.get(supplyEntry.getCounterpartyId());



     return supplyMapper.toSupplyListDto(supplyEntry, counterpartyDto, sum);

    }

    public PageSupplyResponseDto getSupplyEntryList(SupplyRequestDto requestDto) {
        Pageable pageable = PageRequest.of(requestDto.page(), requestDto.size(),
                Sort.by(Sort.Direction.fromString(requestDto.sortDirection()), requestDto.sortedField()));

        Specification<SupplyEntry> spec = SupplySpecification.supplySpecification(
                requestDto.invoiceNumber(),
                requestDto.dateSupplies(),
                requestDto.counterpartyId()
        );

        Page<SupplyEntry> suppliesPage = supplyEntryRepository.findAll(spec, pageable);

        List<Long> supplyEntryIds = suppliesPage.getContent().stream()
                .map(SupplyEntry::getId)
                .collect(Collectors.toList());

        // Получаем суммы для всех поставок в одной запросе
        Map<Long, BigDecimal> totalAmountMap;
        if (!supplyEntryIds.isEmpty()) {
            List<Object[]> results = supplyRepository.getTotalAmountsBySupplyEntryIds(supplyEntryIds);
            totalAmountMap = results.stream()
                    .collect(Collectors.toMap(
                            row -> ((Number) row[0]).longValue(),
                            row -> (BigDecimal) row[1]
                    ));
        } else {
            totalAmountMap = new HashMap<>();
        }

        Set<Long> allCounterpartyIds = suppliesPage.getContent().stream()
                .map(SupplyEntry::getCounterpartyId)
                .collect(Collectors.toSet());

        Map<Long, CounterpartyClientDto> counterpartyClientDto =
                client.getCounterpartyMapByIds(new ArrayList<>(allCounterpartyIds));

        List<SupplyListResponseDto> content = suppliesPage.getContent().stream()
                .map(supply -> {
                    BigDecimal sum = totalAmountMap.getOrDefault(supply.getId(), BigDecimal.ZERO);
                    return supplyMapper.toSupplyListDto(supply, counterpartyClientDto.get(supply.getCounterpartyId()), sum);
                })
                .toList();

        return new PageSupplyResponseDto(
                content,
                suppliesPage.getNumber(),
                suppliesPage.getSize(),
                suppliesPage.getTotalPages(),
                suppliesPage.getTotalElements()
        );
    }

  /*  public PageSupplyResponseDto getSupplyList(SupplyRequestDto requestDto) {
        Pageable pageable = PageRequest.of(requestDto.page(), requestDto.size(), Sort.by(Sort.Direction.fromString(requestDto.sortDirection()), requestDto.sortedField()));

        Specification<Supply> spec = SupplySpecification.supplySpecification(
                requestDto.invoiceNumber(),
                requestDto.dateSupplies(),
                requestDto.counterpartyId()
        );

        Page<Supply> suppliesPage  = supplyRepository.findAll(spec, pageable);

        Set<Long> allCounterpartyIds = suppliesPage.stream()
                .map(Supply::getCounterpartyId)
                .collect(Collectors.toSet());

        Map<Long, CounterpartyClientDto> counterpartyClientDto = client.getCounterpartyMapByIds(new ArrayList<>(allCounterpartyIds));

        List<SupplyListResponseDto> content = suppliesPage.getContent().stream()
                .map(supply -> {
                BigDecimal sum = getTotalAmount(supply);

                return supplyMapper.toSupplyListDto(supply, counterpartyClientDto.get(supply.getCounterpartyId()), sum);
                })
                .toList();

        return new PageSupplyResponseDto(
                content,
                suppliesPage.getNumber(),
                suppliesPage.getSize(),
                suppliesPage.getTotalPages(),
                suppliesPage.getTotalElements()
        );

    }*/

    public Long createSupplyEntry(SupplyEntryCreateDto createDto) {
        String invoiceNumber;

        if (createDto.invoiceNumber() == null || createDto.invoiceNumber().isBlank()) {
            invoiceNumber = generateInvoiceNumber();
        } else {

            if (supplyEntryRepository.existsByInvoiceNumber(createDto.invoiceNumber())) {
                throw new IllegalArgumentException("Invoice number already exists");
            }

            invoiceNumber = createDto.invoiceNumber();
        }

        SupplyEntry supplyEntry = SupplyEntry.builder()
                .invoiceNumber(invoiceNumber)
                .dateSupplies(createDto.dateSupplies())
                .counterpartyId(createDto.counterpartyId())
                .transportExploits(createDto.transportExploits())
                .comment(createDto.comment())
                .build();
        supplyEntryRepository.save(supplyEntry);

        if (createDto.paymentCreateDto() != null
                && createDto.paymentCreateDto().amount() != null) {
            paymentService.createPayment(supplyEntry.getId(), createDto.paymentCreateDto());
        }
        return supplyEntry.getId();
    }

    public void createSupply(Long id, SupplyCreateDto createDto) {
        Product product = productRepository.findById(createDto.productId()).orElseThrow(()-> new NotFoundException("Product not found by ID"));
        SupplyEntry supplyEntry = supplyEntryRepository.findById(id).orElseThrow(()-> new NotFoundException("SupplyEntry not found by ID"));


        Supply supply = Supply.builder()
                .purchasePrice(createDto.purchasePrice())
                .quantity(createDto.quantity())
                .product(product)
                .supplyEntry(supplyEntry)
                .build();

        supplyRepository.save(supply);
    }




    public void update(SupplyEntryUpdateDto updateDto, Long id) {
        SupplyEntry supply = supplyEntryRepository.findById(id).orElseThrow(()-> new NotFoundException("SupplyEntry not found by ID"));

//        if(updateDto.purchasePrice() != null) {
//            if (updateDto.purchasePrice().compareTo(BigDecimal.ZERO) < 0) {
//                throw new IllegalArgumentException("Purchase price cannot be less than 0");
//            }
//            supply.setPurchasePrice(updateDto.purchasePrice());
//        }

        if(updateDto.invoiceNumber() != null) {
            if(updateDto.invoiceNumber().isEmpty()) {
                String inv = generateInvoiceNumber();
                supply.setInvoiceNumber(inv);
            } else {
                supply.setInvoiceNumber(updateDto.invoiceNumber());
            }
        }

        if(updateDto.dateSupplies() != null) {
            supply.setDateSupplies(updateDto.dateSupplies());
        }

        if(updateDto.counterPartyId() != null) {
            supply.setCounterpartyId(updateDto.counterPartyId());
        }

//        if(updateDto.quantity() != null) {
//            if (updateDto.quantity() < 0) {
//                throw new IllegalArgumentException("Quantity cannot be less than 0");
//            }
//            supply.setQuantity(updateDto.quantity());
//        }

        if(updateDto.transportExploits() != null) {
            if (updateDto.transportExploits().compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalArgumentException("Transport exploits cannot be less than 0");
            }
            supply.setTransportExploits(updateDto.transportExploits());
        }

        if(updateDto.comment() != null) {
            supply.setComment(updateDto.comment());
        }

        supplyEntryRepository.save(supply);
    }

    @Transactional
    public void replaceSupplies(Long supplyEntryId, List<SupplyCreateDto> newSupplies) {
        SupplyEntry supplyEntry = supplyEntryRepository.findById(supplyEntryId)
                .orElseThrow(() -> new NotFoundException("SupplyEntry not found"));

        // 1. Удаляем все существующие товары
        List<Supply> existing = supplyRepository.findBySupplyEntryId(supplyEntryId);
        supplyRepository.deleteAll(existing);

        // 2. Создаём новые товары
        List<Supply> toSave = newSupplies.stream()
                .map(dto -> {
                    Product product = productRepository.findById(dto.productId())
                            .orElseThrow(() -> new NotFoundException("Product not found"));
                    return Supply.builder()
                            .purchasePrice(dto.purchasePrice())
                            .quantity(dto.quantity())
                            .product(product)
                            .supplyEntry(supplyEntry)
                            .build();
                })
                .collect(Collectors.toList());
        supplyRepository.saveAll(toSave);
    }

    public void deleteSupplyEntry(Long id) {
        SupplyEntry supplyEntry = supplyEntryRepository.findById(id).orElseThrow(()-> new NotFoundException("SupplyEntry not found by ID"));
        supplyEntryRepository.delete(supplyEntry);
    }

    public void delete(Long id) {
        Supply supply = supplyRepository.findById(id).orElseThrow(()-> new NotFoundException("Supply not found by ID"));
        supplyRepository.delete(supply);
    }

    private String generateInvoiceNumber() {

        int year = Year.now().getValue();

        String invoiceNumber;
        int counter = 1;

        do {
            invoiceNumber = String.format("SUP-%d-%05d", year, counter++);
        } while (supplyEntryRepository.existsByInvoiceNumber(invoiceNumber));

        return invoiceNumber;
    }

    public BigDecimal getTotalAmount(SupplyEntry supplyEntry) {
        List<Supply> supplies = supplyEntry.getSupplies();
        BigDecimal totalProductAmount = BigDecimal.ZERO;

        for (Supply supply : supplies) {
            BigDecimal itemTotal = supply.getPurchasePrice()
                    .multiply(BigDecimal.valueOf(supply.getQuantity()));
            totalProductAmount = totalProductAmount.add(itemTotal);
        }

        if (supplyEntry.getTransportExploits() != null) {
            totalProductAmount = totalProductAmount.add(supplyEntry.getTransportExploits());
        }

        return totalProductAmount;
    }
}
