package com.okli.request_service.service;

import com.okli.request_service.aspect.AuditLog;
import com.okli.request_service.client.ProductClient;
import com.okli.request_service.client.UserClient;
import com.okli.request_service.dto.client_dto.CustomerClientDto;
import com.okli.request_service.dto.client_dto.ProductClientDto;
import com.okli.request_service.dto.create.PaymentCreateDto;
import com.okli.request_service.dto.request.PaymentRequest;
import com.okli.request_service.dto.response.*;
import com.okli.request_service.dto.response.page_response.PageModelResponseDto;
import com.okli.request_service.dto.response.page_response.PagePaymentResponseDto;
import com.okli.request_service.dto.response.stats.*;
import com.okli.request_service.dto.update.PaymentUpdateDto;
import com.okli.request_service.entity.OrderCounterparty;
import com.okli.request_service.entity.Payment;
import com.okli.request_service.entity.PaymentMethod;
import com.okli.request_service.exceptions.NotFoundException;
import com.okli.request_service.mapper.PaymentMapper;
import com.okli.request_service.repository.OrderCounterpartyRepository;
import com.okli.request_service.repository.PaymentMethodRepository;
import com.okli.request_service.repository.PaymentRepository;
import com.okli.request_service.repository.ProductMaterialRepository;
import com.okli.request_service.specification.PaymentSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class PaymentService {

    private final PaymentMethodRepository paymentMethodRepository;
    private final PaymentRepository paymentRepository;
    private final OrderCounterpartyRepository orderCounterpartyRepository;
    private final PaymentMapper paymentMapper;
    private final PaymentSpecification paymentSpecification;
    private final UserClient userClient;
    private final ProductClient productClient;
    private final ProductMaterialRepository productMaterialRepository;
    private static final BigDecimal TARGET_EARNINGS = BigDecimal.valueOf(500_000);

    public PaymentService(PaymentMethodRepository paymentRepository, PaymentRepository paymentRepository1, OrderCounterpartyRepository orderCounterpartyRepository, PaymentMapper paymentMapper, PaymentSpecification paymentSpecification, UserClient userClient, ProductClient productClient, ProductMaterialRepository productMaterialRepository) {
        this.paymentMethodRepository = paymentRepository;
        this.paymentRepository = paymentRepository1;
        this.orderCounterpartyRepository = orderCounterpartyRepository;
        this.paymentMapper = paymentMapper;
        this.paymentSpecification = paymentSpecification;
        this.userClient = userClient;
        this.productClient = productClient;
        this.productMaterialRepository = productMaterialRepository;
    }

    public List<PaymentResponseDto> getPaymentMethods() {
        List<PaymentMethod> paymentMethod = paymentMethodRepository.findAll();
        return paymentMethod.stream()
                .map(paymentMapper::toPaymentMethodDto)
                .toList();
    }

    public PagePaymentResponseDto getPayments(PaymentRequest request) {
        Pageable pageable = PageRequest.of(request.page(), request.size(),
                Sort.by(Sort.Direction.fromString(request.sortDirection()), request.sortedField()));

        Specification<Payment> spec = PaymentSpecification.buildSpecification(request);
        Page<Payment> payments = paymentRepository.findAll(spec, pageable);

        Set<Long> counterpartyIds = payments.getContent().stream()
                .map(p -> p.getOrderCounterparty() != null ? p.getOrderCounterparty().getCounterpartyId() : null)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        // Получаем мапу контрагентов по ID (Feign возвращает Map)
        Map<Long, CustomerClientDto> clientMap;
        if (!counterpartyIds.isEmpty()) {
            clientMap = userClient.getCustomersByIds(new ArrayList<>(counterpartyIds));
        } else {
            clientMap = Collections.emptyMap();
        }

        List<PaymentListResponseDto> content = payments.getContent().stream()
                .map(payment -> {
                    PaymentListResponseDto dto = paymentMapper.toPaymentsDto(payment);
                    Long counterpartyId = payment.getOrderCounterparty() != null
                            ? payment.getOrderCounterparty().getCounterpartyId() : null;
                    CustomerClientDto client = counterpartyId != null ? clientMap.get(counterpartyId) : null;
                    String counterpartyName = (client != null && client.name() != null) ? client.name() : "—";

                    return new PaymentListResponseDto(
                            dto.id(),
                            dto.paymentMethod(),
                            dto.amount(),
                            dto.comment(),
                            dto.datePayment(),
                            dto.orderName(),
                            counterpartyName
                    );
                })
                .collect(Collectors.toList());

        return new PagePaymentResponseDto(
                content,
                payments.getNumber(),
                payments.getSize(),
                payments.getTotalPages(),
                payments.getTotalElements()
        );
    }


/*    public void createPayment(Long orderId, PaymentCreateDto dto) {
        OrderCounterparty orderCounterparty = orderCounterpartyRepository.findById(orderId).orElseThrow(() -> new NotFoundException("OrderCounterparty not found by ID"));
        PaymentMethod paymentMethod = paymentMethodRepository.findById(dto.idPaymentMethod()).orElseThrow(() -> new NotFoundException("PaymentMethod not found by ID"));
        Payment payment = Payment.builder().
                paymentMethod(paymentMethod)
                .amount(dto.amount())
                .orderCounterparty(orderCounterparty)
                .datePayment(LocalDate.now())
                .build();

        paymentRepository.save(payment);
    }*/

    @AuditLog(action = "PAYMENT_ADDED", entity = "ORDER")
    public void addNewPayment(Long orderId, PaymentCreateDto dto) {
        OrderCounterparty orderCounterparty = orderCounterpartyRepository.findById(orderId).orElseThrow(() -> new NotFoundException("OrderCounterparty not found by ID"));
        PaymentMethod paymentMethod = paymentMethodRepository.findById(dto.idPaymentMethod()).orElseThrow(() -> new NotFoundException("PaymentMethod not found by ID"));
        Payment payment = Payment.builder().
                paymentMethod(paymentMethod)
                .amount(dto.amount())
                .comment(dto.comment())
                .datePayment(dto.datePayment())
                .orderCounterparty(orderCounterparty)
                .build();

        paymentRepository.save(payment);
    }


    @AuditLog(action = "PAYMENT_UPDATED", entity = "ORDER")
    public void updatePayment(Long paymentId, PaymentUpdateDto dto) {
        Payment payment = paymentRepository.findById(paymentId).orElseThrow(() -> new NotFoundException("Payment not found by ID"));

        if(dto.datePayment() != null) {
            payment.setDatePayment(dto.datePayment());
        }

        if(dto.comment() != null) {
            payment.setComment(dto.comment());
        }

        paymentRepository.save(payment);
    }

    @AuditLog(action = "PAYMENT_REMOVED", entity = "ORDER")
    public void deletePayment(Long paymentId) {
        Payment payment = paymentRepository.findById(paymentId).orElseThrow(() -> new NotFoundException("Payment not found by ID"));
        paymentRepository.delete(payment);
    }

    public StatisticsResponse getStatistics(LocalDate startDate, LocalDate endDate) {
        if (startDate == null) startDate = LocalDate.MIN;
        if (endDate == null) endDate = LocalDate.MAX;

        // Выручка по платежам
        BigDecimal totalRevenue = paymentRepository.sumPaymentsBetweenDates(startDate, endDate);
        BigDecimal cashAmount = paymentRepository.sumByPaymentMethod("Наличным", startDate, endDate);
        BigDecimal cardAmount = paymentRepository.sumByPaymentMethod("Безнал", startDate, endDate);

        // Сумма заказов (работы + товары)
        BigDecimal worksSum = orderCounterpartyRepository.sumWorksBetweenDates(startDate, endDate);
        BigDecimal materialsSum = orderCounterpartyRepository.sumMaterialsBetweenDates(startDate, endDate);
        BigDecimal totalOrdersSum = worksSum.add(materialsSum);

        BigDecimal supplyCosts = productClient.getSuppliesSum(startDate, endDate);

        // Формируем ответ
        return new StatisticsResponse(totalRevenue, cashAmount, cardAmount, totalOrdersSum, supplyCosts);
    }



    // ---- сегодня и вчера ----

    private BigDecimal getRevenueForDay(LocalDate day) {
        return paymentRepository.sumPaymentsBetweenDates(day, day);
    }

    private long getOrdersCountForDay(LocalDate day) {
        return orderCounterpartyRepository.countByDate(day);
    }

    private long getSoldProductsForDay(LocalDate day) {
        LocalDateTime start = day.atStartOfDay();
        LocalDateTime end = day.plusDays(1).atStartOfDay();
        Long sum = productMaterialRepository.sumSoldProductsByDateRange(start, end);
        return sum != null ? sum : 0;
    }

    private long getNewEmployeesForDay(LocalDate day) {
        try {
            return userClient.getRegistrationDate(day);
        } catch (Exception e) {
            return 0;
        }
    }

    private double calculatePercentChange(long oldVal, long newVal) {
        if (oldVal == 0) return newVal == 0 ? 0 : 100;
        return ((double)(newVal - oldVal) / oldVal) * 100;
    }

    private double calculatePercentChange(BigDecimal oldVal, BigDecimal newVal) {
        if (oldVal.compareTo(BigDecimal.ZERO) == 0) {
            return newVal.compareTo(BigDecimal.ZERO) == 0 ? 0 : 100;
        }
        return newVal.subtract(oldVal).divide(oldVal, 4, RoundingMode.HALF_UP).doubleValue() * 100;
    }

    // ---- топ товаров за текущий месяц ----

    private List<TopProduct> getTopProductsForCurrentMonth() {
        LocalDate now = LocalDate.now();
        LocalDateTime startOfMonth = now.withDayOfMonth(1).atStartOfDay();
        LocalDateTime endOfMonth = now.withDayOfMonth(now.lengthOfMonth()).plusDays(1).atStartOfDay();

        Pageable topLimit = PageRequest.of(0, 5);
        List<Object[]> rows = productMaterialRepository.findTopProductSales(startOfMonth, endOfMonth, topLimit);
        if (rows.isEmpty()) return Collections.emptyList();

        // Собираем все productId из результата запроса
        List<Long> productIds = rows.stream()
                .map(row -> ((Number) row[0]).longValue())
                .collect(Collectors.toList());

        // Вызываем микросервис продуктов для получения имён
        Map<Long, ProductClientDto> productMap = productClient.getProductsByMaterials(productIds);

        long totalQuantity = rows.stream().mapToLong(row -> ((Number) row[1]).longValue()).sum();
        long maxQuantity = ((Number) rows.get(0)[1]).longValue();

        List<TopProduct> result = new ArrayList<>();
        int rank = 1;
        for (Object[] row : rows) {
            Long productId = ((Number) row[0]).longValue();
            long quantity = ((Number) row[1]).longValue();

            String productName = productMap.containsKey(productId)
                    ? productMap.get(productId).name()
                    : "Товар #" + productId;

            int popularity = (int) ((double) quantity / maxQuantity * 100);
            BigDecimal salesPercent = BigDecimal.valueOf((double) quantity / totalQuantity * 100);
            result.add(new TopProduct(rank++, productName, popularity, salesPercent));
        }
        return result;
    }
    // ---- еженедельная выручка для двух месяцев ----

    private List<BigDecimal> getWeeklyRevenueForMonth(YearMonth yearMonth) {
        LocalDate start = yearMonth.atDay(1);
        LocalDate end = yearMonth.atEndOfMonth();
        List<BigDecimal> weeks = new ArrayList<>();
        LocalDate weekStart = start;
        while (!weekStart.isAfter(end)) {
            LocalDate weekEnd = weekStart.plusDays(6);
            if (weekEnd.isAfter(end)) weekEnd = end;
            BigDecimal revenue = paymentRepository.sumPaymentsBetweenDates(weekStart, weekEnd);
            weeks.add(revenue != null ? revenue : BigDecimal.ZERO);
            weekStart = weekEnd.plusDays(1);
        }
        return weeks;
    }

    // ---- заработок компании (текущий месяц, цель) ----

    private CompanyEarnings getCompanyEarnings() {
        LocalDate now = LocalDate.now();
        LocalDateTime startOfMonth = now.withDayOfMonth(1).atStartOfDay();
        LocalDateTime endOfMonth = now.withDayOfMonth(now.lengthOfMonth()).plusDays(1).atStartOfDay();

        // Сумма оплат за текущий месяц
        BigDecimal total = paymentRepository.sumPaymentsBetweenDates(startOfMonth.toLocalDate(), endOfMonth.toLocalDate());
        if (total == null) total = BigDecimal.ZERO;

        // Процент изменения к прошлому месяцу
        YearMonth previousYearMonth = YearMonth.from(now).minusMonths(1);
        LocalDate prevStart = previousYearMonth.atDay(1);
        LocalDate prevEnd = previousYearMonth.atEndOfMonth();
        BigDecimal previousTotal = paymentRepository.sumPaymentsBetweenDates(prevStart, prevEnd);
        if (previousTotal == null) previousTotal = BigDecimal.ZERO;
        int changePercent = (int) Math.round(calculatePercentChange(previousTotal, total));

        // Процент выполнения цели (максимум 100%)
        int targetPercent = (int) Math.min(100, total.divide(TARGET_EARNINGS, 2, RoundingMode.HALF_UP).doubleValue() * 100);
        return new CompanyEarnings(total, changePercent, targetPercent);
    }



    public DashboardResponse getDashboardData() {
        LocalDate today = LocalDate.now();
        LocalDate yesterday = today.minusDays(1);

        // Продажи сегодня (оплаты)
        BigDecimal revenueToday = getRevenueForDay(today);
        BigDecimal revenueYesterday = getRevenueForDay(yesterday);
        int salesChangePercent = (int) Math.round(calculatePercentChange(revenueYesterday, revenueToday));

        // Заявки сегодня
        long ordersToday = getOrdersCountForDay(today);
        long ordersYesterday = getOrdersCountForDay(yesterday);
        int ordersChangePercent = (int) Math.round(calculatePercentChange(ordersYesterday, ordersToday));

        // Проданные товары сегодня
        long soldProductsToday = getSoldProductsForDay(today);
        long soldProductsYesterday = getSoldProductsForDay(yesterday);
        int soldProductsChangePercent = (int) Math.round(calculatePercentChange(soldProductsYesterday, soldProductsToday));

        // Новые сотрудники сегодня
        long newEmployeesToday = getNewEmployeesForDay(today);
        long newEmployeesYesterday = getNewEmployeesForDay(yesterday);
        int newEmployeesChangePercent = (int) Math.round(calculatePercentChange(newEmployeesYesterday, newEmployeesToday));

        TodayStats todayStats = new TodayStats(
                revenueToday,
                salesChangePercent,
                (int) ordersToday,
                ordersChangePercent,
                (int) soldProductsToday,
                soldProductsChangePercent,
                (int) newEmployeesToday,
                newEmployeesChangePercent
        );

        List<TopProduct> topProducts = getTopProductsForCurrentMonth();

        YearMonth currentMonth = YearMonth.now();
        YearMonth previousMonth = currentMonth.minusMonths(1);
        WeeklyPerformance weeklyPerformance = new WeeklyPerformance(
                getWeeklyRevenueForMonth(currentMonth),
                getWeeklyRevenueForMonth(previousMonth)
        );

        CompanyEarnings companyEarnings = getCompanyEarnings();

        List<Integer> monthlyVisits = getMonthlyVisitsForYear(2026);

        return new DashboardResponse(todayStats, topProducts, weeklyPerformance, companyEarnings, monthlyVisits);
    }

    public List<Integer> getMonthlyVisitsForYear(int year) {
        LocalDateTime startOfYear = LocalDate.of(year, 1, 1).atStartOfDay();
        LocalDateTime startOfNextYear = LocalDate.of(year + 1, 1, 1).atStartOfDay();

        List<MonthlyStat> stats  = userClient.getVisitsCountForDate(startOfYear, startOfNextYear);

        List<Integer> result = new ArrayList<>(Collections.nCopies(12, 0));
        for (MonthlyStat stat : stats) {
            result.set(stat.month() - 1, (int) stat.count());
        }
        return result;
    }}



