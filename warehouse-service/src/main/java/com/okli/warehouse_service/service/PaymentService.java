package com.okli.warehouse_service.service;


import com.okli.request_service.entity.PaymentMethod;
import com.okli.warehouse_service.dto.create.PaymentCreateDto;
import com.okli.warehouse_service.entity.SupplyEntry;
import com.okli.warehouse_service.entity.SupplyPayment;
import com.okli.warehouse_service.exceptions.NotFoundException;
import com.okli.warehouse_service.repository.SupplyEntryRepository;
import com.okli.warehouse_service.repository.SupplyPaymentRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class PaymentService {

    private final SupplyPaymentRepository paymentRepository;
    private final SupplyEntryRepository supplyEntryRepository;

    public PaymentService(SupplyPaymentRepository paymentRepository, SupplyEntryRepository supplyEntryRepository) {
        this.paymentRepository = paymentRepository;
        this.supplyEntryRepository = supplyEntryRepository;
    }

//    public List<PaymentResponseDto> getPayments() {
//        List<PaymentMethod> paymentMethod = paymentMethodRepository.findAll();
//        return paymentMethod.stream()
//                .map(paymentMapper::toPaymentMethodDto)
//                .toList();
//    }


   public void createPayment(Long supplyEntryId, PaymentCreateDto dto) {
        SupplyEntry supplyEntry = supplyEntryRepository.findById(supplyEntryId).orElseThrow(() -> new NotFoundException("SupplyEntry not found by ID"));

        SupplyPayment payment = SupplyPayment.builder().
                paymentMethodId(dto.paymentMethodId())
                .amount(dto.amount())
                .supplyEntry(supplyEntry)
                .datePayment(LocalDate.now())
                .comment(dto.comment())
                .build();

        paymentRepository.save(payment);
    }

//    @AuditLog(action = "PAYMENT_ADDED", entity = "ORDER")
//    public void addNewPayment(Long orderId, PaymentCreateDto dto) {
//        OrderCounterparty orderCounterparty = orderCounterpartyRepository.findById(orderId).orElseThrow(() -> new NotFoundException("OrderCounterparty not found by ID"));
//        PaymentMethod paymentMethod = paymentMethodRepository.findById(dto.idPaymentMethod()).orElseThrow(() -> new NotFoundException("PaymentMethod not found by ID"));
//        Payment payment = Payment.builder().
//                paymentMethod(paymentMethod)
//                .amount(dto.amount())
//                .comment(dto.comment())
//                .datePayment(dto.datePayment())
//                .orderCounterparty(orderCounterparty)
//                .build();
//
//        paymentRepository.save(payment);
//    }
//
//
//    @AuditLog(action = "PAYMENT_UPDATED", entity = "ORDER")
//    public void updatePayment(Long paymentId, PaymentUpdateDto dto) {
//        Payment payment = paymentRepository.findById(paymentId).orElseThrow(() -> new NotFoundException("Payment not found by ID"));
//
//        if(dto.datePayment() != null) {
//            payment.setDatePayment(dto.datePayment());
//        }
//
//        if(dto.comment() != null) {
//            payment.setComment(dto.comment());
//        }
//
//        paymentRepository.save(payment);
//    }
//
//    @AuditLog(action = "PAYMENT_REMOVED", entity = "ORDER")
//    public void deletePayment(Long paymentId) {
//        Payment payment = paymentRepository.findById(paymentId).orElseThrow(() -> new NotFoundException("Payment not found by ID"));
//        paymentRepository.delete(payment);
//    }


}
