package com.okli.request_service.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.okli.request_service.client.ProductClient;
import com.okli.request_service.client.UserClient;
import com.okli.request_service.dto.client_dto.*;
import com.okli.request_service.dto.create.CreateOrderFullDto;
import com.okli.request_service.dto.create.ProductMaterialCreateDto;
import com.okli.request_service.dto.request.OrdersRequestDto;
import com.okli.request_service.dto.response.*;
import com.okli.request_service.dto.response.page_response.PageOrderResponseDto;
import com.okli.request_service.dto.update.UpdateOrderDto;
import com.okli.request_service.entity.*;
import com.okli.request_service.entity.compound_key.IdEmployeeOrder;
import com.okli.request_service.entity.compound_key.IdEmployeeWork;
import com.okli.request_service.entity.compound_key.IdMarkOrder;
import com.okli.request_service.entity.compound_key.IdModelOrder;
import com.okli.request_service.entity.enums.ActionType;
import com.okli.request_service.entity.enums.DiscountType;
import com.okli.request_service.entity.enums.OrderStatus;
import com.okli.request_service.exceptions.NotFoundException;
import com.okli.request_service.mapper.OrderMapper;
import com.okli.request_service.mapper.StatusMapper;
import com.okli.request_service.mapper.TypeMapper;
import com.okli.request_service.repository.*;
import com.okli.request_service.security.JwtUserDetails;
import com.okli.request_service.specification.OrderSpecification;
import io.jsonwebtoken.Claims;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import com.okli.request_service.aspect.AuditLog;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;


@Service
public class OrderService {

    private final OrderCounterpartyRepository orderRepository;
    private final TypeOrderRepository typeOrderRepository;
    private final ModelRepository modelRepository;
    private final MarkRepository markRepository;
    private final ModelOrderRepository modelOrderRepository;
    private final MarkOrderRepository markOrderRepository;
    private final ProductMaterialRepository productMaterialRepository;
    private final WorkRepository workRepository;
    private final EmployeeOrderRepository employeeOrderRepository;
    private final StatusOrderRepository statusOrderRepository;
    private static final String CHARS =
            "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    private static final SecureRandom RANDOM = new SecureRandom();
    private final ProductClient productClient;
    private final UserClient userClient;
    private final OrderMapper orderMapper;
    private final PaymentRepository paymentRepository;
    private final FileOrderService fileOrderService;
    private final OrderSpecification orderSpecification;
    private final StatusMapper statusMapper;
    private final TypeMapper typeMapper;

    public OrderService(OrderCounterpartyRepository orderRepository, TypeOrderRepository typeOrderRepository, ModelRepository modelRepository,
                        MarkRepository markRepository, ModelOrderRepository modelOrderRepository, MarkOrderRepository markOrderRepository, ProductMaterialRepository productMaterialRepository, WorkRepository workRepository, EmployeeOrderRepository employeeOrderRepository,
                        StatusOrderRepository statusOrderRepository,
                        ProductClient productClient, UserClient userClient, OrderMapper orderMapper, PaymentRepository paymentRepository, FileOrderService fileOrderService, OrderSpecification orderSpecification, StatusMapper statusMapper, TypeMapper typeMapper) {
        this.orderRepository = orderRepository;
        this.typeOrderRepository = typeOrderRepository;
        this.modelRepository = modelRepository;
        this.markRepository = markRepository;
        this.modelOrderRepository = modelOrderRepository;
        this.markOrderRepository = markOrderRepository;
        this.productMaterialRepository = productMaterialRepository;
        this.workRepository = workRepository;
        this.employeeOrderRepository = employeeOrderRepository;
        this.statusOrderRepository = statusOrderRepository;
        this.productClient = productClient;
        this.userClient = userClient;
        this.orderMapper = orderMapper;
        this.paymentRepository = paymentRepository;
        this.fileOrderService = fileOrderService;
        this.orderSpecification = orderSpecification;
        this.statusMapper = statusMapper;
        this.typeMapper = typeMapper;

    }

    public List<StatusResponseDto> getStatuses() {
        List<StatusOrder> statusOrders = statusOrderRepository.findAll();

        return statusOrders.stream()
                .map(statusMapper::toStatusDto)
                .toList();
    }

    public List<TypeResponseDto> getTypes() {
        List<TypeOrder> typeOrders = typeOrderRepository.findAll();

        return typeOrders.stream()
                .map(typeMapper::toTypeDto)
                .toList();
    }

    public Map<Long, OrderClientDto> getOrderByIds(Set<Long> orderIds) {
        List<OrderCounterparty> orders = orderRepository.findAllById(orderIds);

        return orders.stream()
                .collect(Collectors.toMap(
                        OrderCounterparty::getId,
                        order -> new OrderClientDto(order.getId(), order.getNumberOrder())
                ));
    }

    //TODO: Добавить новые фильтрации с просроченнами текущими, и неоплаченными
    //TODO: Возможно проработать вывод просроченной даты хз
    /**
     *
     * Возвращает страницу заказов с учетом фильтров (даты, статуса, клиента, мастеров, цены, номера, моделей).
     *
     * @param requestDto Объект с параметрами фильтрации и настройками пагинации.
     *
     * @return  Объект, содержащий список найденных заказов и данные о страницах.
     *
     * */
    public PageOrderResponseDto getOrders(OrdersRequestDto requestDto) {
        Pageable pageable = PageRequest.of(requestDto.page(), requestDto.size(), Sort.by(Sort.Direction.fromString(requestDto.sortDirection()), requestDto.sortedField()));

        Specification<OrderCounterparty> spec = orderSpecification.orderCounterpartySpecification(
                requestDto.statusIdList(),
                requestDto.modelIdList(),
                requestDto.clientName(),
                requestDto.dateOrder(),
                requestDto.cost(),
                requestDto.masterIdList(),
                requestDto.numberOrder(),
                requestDto.counterpartyId()
        );

        Page<OrderCounterparty> ordersPage  = orderRepository.findAll(spec, pageable);

        Set<Long> allProductIds = ordersPage.stream()
                .flatMap(order -> Optional.ofNullable(order.getProductMaterials())
                        .orElse(Collections.emptyList())
                        .stream())
                .map(ProductMaterial::getIdProduct)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<Long, ProductClientDto> allProductsMap = productClient.getProductsByMaterials(
                new ArrayList<>(allProductIds)
        );



        Map<Long, CustomerClientDto> customersMap = new HashMap<>();
        for (OrderCounterparty order : ordersPage.getContent()) {
            CustomerClientDto client = userClient.getCustomerByOrderId(order.getId());
            customersMap.put(order.getCounterpartyId(), client);
        }



        Set<Long> masterIds = ordersPage.stream()
                .flatMap(order -> Optional.ofNullable(order.getEmployeeOrders()).orElse(Collections.emptyList()).stream())
                .map(employeeOrder -> employeeOrder.getId().getIdEmployee())
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<Long, EmployeeClientDto> workersMap;
        if (!masterIds.isEmpty()) {
            workersMap = userClient.getEmployeesByIds(new ArrayList<>(masterIds));
        } else {
            workersMap = Collections.emptyMap();
        }

        List<OrderListResponseDto> content = ordersPage.getContent().stream()
                .map(order -> {


                    CustomerClientDto client =
                            customersMap.get(order.getCounterpartyId());

                    Map<Long, ProductClientDto> productMap = Optional.ofNullable(order.getProductMaterials())
                            .orElse(Collections.emptyList())
                            .stream()
                            .map(ProductMaterial::getIdProduct)
                            .distinct()
                            .filter(id -> allProductsMap.get(id) != null)
                            .collect(Collectors.toMap(
                                    id -> id,
                                    id -> allProductsMap.get(id),
                                    (a, b) -> a
                            ));

                    List<EmployeeClientDto> workers = Optional.ofNullable(order.getEmployeeOrders())
                            .orElse(Collections.emptyList())
                            .stream()
                            .map(employeeOrder -> workersMap.get(employeeOrder.getId().getIdEmployee()))
                            .filter(Objects::nonNull)
                            .toList();

                    long days = order.getDateOrder() != null
                            ? ChronoUnit.DAYS.between(LocalDate.now(), order.getDateOrder())
                            : 0;
                    String expired = String.valueOf(days);

                    OrderFinanceDto finance = calculate(
                            order.getWorks(),
                            order.getProductMaterials(),
                            order.getPayments(),
                            productMap
                    );

                    return orderMapper.toAllOrderDto(order, client, finance, expired, workers);
                })
                .toList();

        return new PageOrderResponseDto(
                content,
                ordersPage.getNumber(),
                ordersPage.getSize(),
                ordersPage.getTotalPages(),
                ordersPage.getTotalElements()
        );

    }

    public OrderInfoResponseDto getOrderById(Long orderId) {
        OrderCounterparty orderCounterparty = orderRepository.findByIdFull(orderId)
                .orElseThrow(() -> new NotFoundException("OrderCounterparty not found by ID"));

        CustomerClientDto customer = userClient.getCustomerByOrderId(orderCounterparty.getId());
        List<ProductMaterial> productMaterialList = productMaterialRepository.findProductMaterialByOrderCounterparty_Id(orderId);

        Set<Long> allProductIds = productMaterialList.stream()
                .map(ProductMaterial::getIdProduct)
                .collect(Collectors.toSet());

        Map<Long, ProductClientDto> allProductsMap = productClient.getProductsByMaterials(
                new ArrayList<>(allProductIds)
        );



        OrderFinanceDto finance = calculate(
                orderCounterparty.getWorks(),
                orderCounterparty.getProductMaterials(),
                orderCounterparty.getPayments(),
                allProductsMap
        );

        BigDecimal contributed = paymentRepository.getTotalPayment(orderId);
        BigDecimal sumMaterials = calculateSumMaterials(orderCounterparty, allProductsMap);
        BigDecimal sumWorks = calculateSumWorks(orderCounterparty);

        OrderInfoResponseDto orderDto = orderMapper.toOrderInfoDto(
                orderCounterparty, customer, finance, contributed, sumMaterials, sumWorks
        );

        List<WorkAllResponseDto> worksWithWorker = orderDto.workDtoList().stream()
                .map(work -> {
                    EmployeeClientDto worker = userClient.getEmployeeByWork(work.id());
                    BigDecimal amount;
                    if ("PERCENT".equals(work.discountType())) {
                        amount = work.price()
                                .multiply(BigDecimal.valueOf(work.quantity()))
                                .multiply(BigDecimal.ONE.subtract(work.discount().divide(BigDecimal.valueOf(100))));
                    } else { // AMOUNT или null (абсолютная)
                        amount = work.price()
                                .multiply(BigDecimal.valueOf(work.quantity()))
                                .subtract(work.discount());
                    }
                    amount = amount.max(BigDecimal.ZERO);
                    return new WorkAllResponseDto(
                            work.id(),
                            work.workTemplatesResponseDto(),
                            work.price(),
                            work.quantity(),
                            work.discount(),
                            work.discountType(),
                            worker,
                            amount
                    );
                })
                .filter(Objects::nonNull)
                .collect(Collectors.toList());

// Пересчитываем корректную сумму работ
        BigDecimal correctSumWorks = worksWithWorker.stream()
                .map(WorkAllResponseDto::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<ProductMaterialAllResponseDto> productMaterialDtos = productMaterialList.stream()
                .map(pm -> {
                    ProductClientDto product = allProductsMap.get(pm.getIdProduct());
                    if (product == null) return null;

                    BigDecimal price = product.retailPrice() != null ? product.retailPrice() : BigDecimal.ZERO;
                    BigDecimal quantity = BigDecimal.valueOf(pm.getQuantity() != null ? pm.getQuantity() : 0);
                    BigDecimal discount = pm.getDiscount() != null ? pm.getDiscount() : BigDecimal.ZERO;
                    DiscountType type = pm.getDiscountType();

                    BigDecimal amount;
                    BigDecimal total = price.multiply(quantity);
                    if (type == null || discount.compareTo(BigDecimal.ZERO) == 0) {
                        amount = total;
                    } else if (type == DiscountType.PERCENT) {
                        BigDecimal percent = discount.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
                        amount = total.subtract(total.multiply(percent));
                    } else { // AMOUNT
                        amount = total.subtract(discount).max(BigDecimal.ZERO);
                    }
                    String discountTypeName = type != null ? type.name() : null;

                    return new ProductMaterialAllResponseDto(
                            pm.getId(),
                            product,
                            pm.getQuantity(),
                            pm.getDiscount(),
                            discountTypeName,
                            amount
                    );
                })
                .filter(Objects::nonNull)
                .collect(Collectors.toList());

        return new OrderInfoResponseDto(
                orderDto.numberOrder(),
                orderDto.typeOrderDto(),
                orderDto.statusDto(),
                orderDto.marksOrder(),
                orderDto.orderDescription(),
                orderDto.reasonOrder(),
                orderDto.productCondition(),
                orderDto.dateOrder(),
                orderDto.note(),
                orderDto.customerClientDto(),
                orderDto.modelDtoList(),
                orderDto.orderFinanceDto(),
                productMaterialDtos,
                orderDto.sumProductMaterial(),
                worksWithWorker,
                correctSumWorks,
                orderDto.paymentOrderResponseDtoList(),
                orderDto.contributed(),
                orderDto.fileOrderResponseDtos()
        );
    }

    //В task нужно
    public OrderClientDto getOrder(Long orderId) {
        OrderCounterparty orderCounterparty = orderRepository.findById(orderId).orElseThrow();
        return orderMapper.toOrder(orderCounterparty);
    }

    //в task ищем
    public ExistsResponse findOrderById(Long id) {
        return new ExistsResponse(orderRepository.existsById(id));
    }

    public  OrderFinanceDto calculate(
                                     List<Work> works,
                                     List<ProductMaterial> materials,
                                     List<Payment> payments,
                                     Map<Long, ProductClientDto> products) {


        BigDecimal revenue = BigDecimal.ZERO;
        BigDecimal cost = BigDecimal.ZERO;
        BigDecimal paid = BigDecimal.ZERO;

        // --- WORKS ---
        for (Work w : works) {

            BigDecimal qty = BigDecimal.valueOf(w.getQuantity());

            // Выручка
            BigDecimal total = applyDiscount(
                    w.getPrice(),
                    BigDecimal.valueOf(w.getQuantity()),
                    w.getDiscountType(),
                    w.getDiscount()
            );

            revenue = revenue.add(total);


            // Себестоимость
            BigDecimal base = w.getWorkTemplate()
                    .getBasePrice();

            if (base != null) {
                cost = cost.add(base.multiply(qty));
            }
        }

        // --- MATERIALS ---
        for (ProductMaterial m : materials) {
            ProductClientDto product = products.get(m.getIdProduct());

            // Проверка, что продукт найден
            if (product == null) {
                continue;
            }

            BigDecimal qty = BigDecimal.valueOf(m.getQuantity());

            // --- Выручка (retailPrice) ---
            BigDecimal retailPrice = product.retailPrice();
            if (retailPrice == null) {
                continue; // или выбросить исключение, если это критично
            }

            BigDecimal total = applyDiscount(
                    retailPrice,
                    qty,
                    m.getDiscountType(),
                    m.getDiscount()
            );
            revenue = revenue.add(total);

            // --- Себестоимость (purchasePrice) ---
            BigDecimal purchasePrice = product.purchasePrice();
            if (purchasePrice == null) {
                continue; // пропускаем добавление себестоимости
            }

            cost = cost.add(purchasePrice.multiply(qty));
        }

        // --- PAYMENTS ---
        for (Payment p : payments) {
            if (p.getAmount() != null) {
                paid = paid.add(p.getAmount());
            }
        }

        BigDecimal grossProfit = revenue.subtract(cost);

        return new OrderFinanceDto(
                revenue,
                paid,
                grossProfit
        );
    }

    //@PostMapping("/orders/calculate")
    //public BigDecimal calculateTotal(@RequestBody OrderDraftDto draft) {
    //    return orderService.calculateTotal(draft);
    //}

    public BigDecimal calculatePreOrder(
            List<PreOrderWorkDto> works,
            List<PreOrderMaterialDto> materials
    ) {
        BigDecimal revenue = BigDecimal.ZERO;
        BigDecimal cost = BigDecimal.ZERO;

        // --- WORKS ---
        for (PreOrderWorkDto w : works) {
            BigDecimal qty = BigDecimal.valueOf(w.quantity());

            BigDecimal total = applyDiscount(
                    w.price(),
                    qty,
                    w.discountType(),
                    w.discount()
            );
            revenue = revenue.add(total);

        }

        // --- MATERIALS ---
        for (PreOrderMaterialDto m : materials) {
            BigDecimal qty = BigDecimal.valueOf(m.quantity());

            BigDecimal total = applyDiscount(
                    m.retailPrice(),
                    qty,
                    m.discountType(),
                    m.discount()
            );
            revenue = revenue.add(total);

            cost = cost.add(m.purchasePrice().multiply(qty));
        }

        BigDecimal grossProfit = revenue.subtract(cost);

        return grossProfit;

    }

/*
    //Создание DRAFT-заказа для других
    @Transactional
    public Long createDraftOrder(Long counterpartyId) {
        OrderCounterparty order = new OrderCounterparty();
        order.setCounterpartyId(counterpartyId);
        order.setStatus(OrderStatus.DRAFT);

        for (int i = 0; i < 10; i++) { // ограничим попытки
            try {
                order.setNumberOrder(generateOrderNumber(5, 20));
                return order.getId();
            } catch (DataIntegrityViolationException e) {
                // номер уже существует → пробуем ещё раз
            }
        }


        throw new IllegalStateException(
                "Не удалось сгенерировать уникальный номер заказа"
        );    }*/

    // LocalDate dateOrder,
    //        BigDecimal amount,
    //        String orderDescription,
    //        String reasonOrder,
    //        String productCondition,
    //        String note,
    //        List<Long> idsModel,
    //        Long idTypeOrder,
    //        List<Long> idsMarks


    /**
     * Ценообразование отдельно формируется и на фронте хранится, ещё до создания может.
     * Т.е. первые данных хранятся на фронте, а потом сюда переносится в бд
     */

    /**
     * Сотрудники добавляются как в саму заявку, так и участвуют в работах и тд
     *
     */
    //TODO В таблице AUDIO LOG ПРИ СОЗДАНИИ УБРАЛ nOT NULL С ЭНТИТИ НУЖНО АЙДИ ЗАКАЗА ПОЛУЧАТЬ КАК Я ПОНЯЛ И создание не работает и номер заказа не форируется
    @AuditLog(action = "ORDER_CREATED", entity = "ORDER")
    @Transactional
    public void createOrder(CreateOrderFullDto dto) {


        StatusOrder statusOrder = statusOrderRepository.findById(1L).orElseThrow(() -> new NotFoundException("StatusOrder not found by ID"));

//        TypeOrder typeOrder = typeOrderRepository.findById(dto.getOrder().idTypeOrder()).orElseThrow(() -> new NotFoundException("TypeOrder not found by ID"));

    OrderCounterparty order = new OrderCounterparty();

/*
        order.setDateOrder(dto.getOrder().dateOrder());
*/

        order.setStatusOrder(statusOrder);
        order.setOrderDescription(dto.getOrder().orderDescription());
        order.setReasonOrder(dto.getOrder().reasonOrder());
        order.setProductCondition(dto.getOrder().productCondition());
        order.setNote(dto.getOrder().note());
        order.setCounterpartyId(dto.getCounterparty().counterpartyId());
        order.setCreatedAt(LocalDateTime.now());
        order.setDateOrder(LocalDate.now());
        order.setNumberOrder(generateOrderNumber(1, 9));

        order = orderRepository.save(order);

        if(dto.getCounterparty().masterIdList() != null
                && !dto.getCounterparty().masterIdList().isEmpty()) {

            if (order.getEmployeeOrders() == null) {
                order.setEmployeeOrders(new ArrayList<>());
            }

            for(Long employeeId : dto.getCounterparty().masterIdList()) {
                EmployeeOrder eo = new EmployeeOrder();
                eo.setId(new IdEmployeeOrder(employeeId, order.getId()));
                eo.setOrderCounterparty(order);
                order.getEmployeeOrders().add(eo);
            }
        }


        if (dto.getOrder().idsModel() != null) {
            for (Long modelId : dto.getOrder().idsModel()) {

                Model model = modelRepository.getReferenceById(modelId);

                ModelOrder modelOrder = new ModelOrder();
                modelOrder.setIdModelOrder(
                        new IdModelOrder(modelId, order.getId())
                );
                modelOrder.setModel(model);
                modelOrder.setOrderCounterparty(order);

                modelOrderRepository.save(modelOrder);
            }
        }

        if (dto.getOrder().idsMarks() != null) {
            for (Long markId : dto.getOrder().idsMarks()) {

                Mark mark = markRepository.getReferenceById(markId);

                MarkOrder markOrder = new MarkOrder();
                markOrder.setIdMarkOrder(
                        new IdMarkOrder(markId, order.getId())
                );
                markOrder.setMark(mark);
                markOrder.setOrderCounterparty(order);
                markOrder.setLastDay(dto.getOrder().lastDay());

                markOrderRepository.save(markOrder);
            }
        }

        orderRepository.save(order);
    }

    @AuditLog(action = "ORDER_UPDATED", entity = "ORDER")
    @Transactional
    public void updateOrder(Long orderId, UpdateOrderDto dto) {
        OrderCounterparty order = orderRepository.findById(orderId)
                .orElseThrow(() -> new NotFoundException("OrderCounterparty not found by ID"));


        if (dto.dateOrder() != null) {
            order.setDateOrder(dto.dateOrder());
        }

        if (dto.orderDescription() != null) {
            order.setOrderDescription(dto.orderDescription());
        }

        if (dto.reasonOrder() != null) {
            order.setReasonOrder(dto.reasonOrder());
        }

        if (dto.productCondition() != null) {
            order.setProductCondition(dto.productCondition());
        }

        if (dto.note() != null) {
            order.setNote(dto.note());
        }

        if (dto.counterpartyId() != null) {
            order.setCounterpartyId(dto.counterpartyId());
        }

        if (dto.idStatus() != null) {
            StatusOrder statusOrder = statusOrderRepository.findById(dto.idStatus()).orElseThrow(() -> new NotFoundException("StatusOrder not found by ID"));
            order.setStatusOrder(statusOrder);
            statusOrderRepository.save(statusOrder);
        }

        if (dto.idTypeOrder() != null) {
            TypeOrder typeOrder = typeOrderRepository.getReferenceById(dto.idTypeOrder());
            order.setTypeOrder(typeOrder);
        }

        if (dto.idsModel() != null) {
            List<ModelOrder> newModelOrders = new ArrayList<>();
            for (Long modelId : dto.idsModel()) {
                Model model = modelRepository.findById(modelId)
                        .orElseThrow(() -> new NotFoundException("Model not found: " + modelId));
                ModelOrder modelOrder = new ModelOrder();
                modelOrder.setOrderCounterparty(order);
                modelOrder.setModel(model);
                IdModelOrder id = new IdModelOrder();
                id.setIdModel(modelId);
                id.setIdOrder(order.getId());
                modelOrder.setIdModelOrder(id);
                newModelOrders.add(modelOrder);
            }
             order.getModelOrders().clear();
            order.getModelOrders().addAll(newModelOrders);
        }

        if (dto.idsMarks() != null) {
            List<MarkOrder> newMarkOrders = new ArrayList<>();
            for (Long markId : dto.idsMarks()) {
                Mark mark = markRepository.findById(markId)
                        .orElseThrow(() -> new NotFoundException("Mark not found: " + markId));
                MarkOrder markOrder = new MarkOrder();
                markOrder.setOrderCounterparty(order);
                markOrder.setMark(mark);
                IdMarkOrder id = new IdMarkOrder();
                id.setIdMark(markId);
                id.setIdOrder(order.getId());
                markOrder.setIdMarkOrder(id);
                 if (markId == 1 && dto.lastDay() != null) markOrder.setLastDay(dto.lastDay());
                newMarkOrders.add(markOrder);
            }
            order.getMarkOrders().clear();
            order.getMarkOrders().addAll(newMarkOrders);
        }

        orderRepository.save(order);
    }

    public void deleteOrder(Long orderId) {
        OrderCounterparty orderCounterparty = orderRepository.findById(orderId).orElseThrow(() -> new NotFoundException("OrderCounterparty not found by ID"));
        orderRepository.delete(orderCounterparty);
    }








    private String generateOrderNumber(int minLen, int maxLen) {
        int length = RANDOM.nextInt(maxLen - minLen + 1) + minLen;

        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(CHARS.charAt(RANDOM.nextInt(CHARS.length())));
        }
        return sb.toString();
    }

    private BigDecimal applyDiscount(
            BigDecimal price,
            BigDecimal quantity,
            DiscountType type,
            BigDecimal discountValue
    ) {
        if (price == null || quantity == null) {
            return BigDecimal.ZERO;
        }
        BigDecimal total = price.multiply(quantity);

        if (type == null || discountValue == null) {
            return total;
        }

        BigDecimal result = switch (type) {

            case PERCENT -> {
                BigDecimal percent = discountValue.divide(
                        BigDecimal.valueOf(100),
                        4,
                        RoundingMode.HALF_UP
                );
                yield total.subtract(total.multiply(percent));
            }

            case AMOUNT -> total.subtract(discountValue);
        };

        return result.max(BigDecimal.ZERO);
    }

    private BigDecimal calculateSumMaterials(OrderCounterparty order, Map<Long, ProductClientDto> productMap) {
        if (order.getProductMaterials() == null) return BigDecimal.ZERO;

        return order.getProductMaterials().stream()
                .map(pm -> {
                    ProductClientDto product = productMap.get(pm.getIdProduct());
                    BigDecimal price = (product != null && product.retailPrice() != null)
                            ? product.retailPrice()
                            : BigDecimal.ZERO;
                    BigDecimal quantity = (pm.getQuantity() != null)
                            ? BigDecimal.valueOf(pm.getQuantity())
                            : BigDecimal.ZERO;
                    BigDecimal discount = (pm.getDiscount() != null) ? pm.getDiscount() : BigDecimal.ZERO;
                    DiscountType type = pm.getDiscountType();

                    BigDecimal total = price.multiply(quantity);
                    if (type == null || discount.compareTo(BigDecimal.ZERO) == 0) {
                        return total;
                    }

                    if (type == DiscountType.PERCENT) {
                        BigDecimal percent = discount.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
                        return total.subtract(total.multiply(percent));
                    } else { // AMOUNT
                        return total.subtract(discount).max(BigDecimal.ZERO);
                    }
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal calculateSumWorks(OrderCounterparty order) {
        if (order.getWorks() == null) return BigDecimal.ZERO;

        return order.getWorks().stream()
                .map(work -> {
                    BigDecimal price = work.getPrice() != null ? work.getPrice() : BigDecimal.ZERO;
                    BigDecimal quantity = BigDecimal.valueOf(work.getQuantity() != null ? work.getQuantity() : 0);
                    BigDecimal discount = work.getDiscount() != null ? work.getDiscount() : BigDecimal.ZERO;
                    return price.multiply(quantity).subtract(discount);
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
