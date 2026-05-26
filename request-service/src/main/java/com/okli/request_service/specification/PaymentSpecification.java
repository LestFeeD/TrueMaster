package com.okli.request_service.specification;

import com.okli.request_service.dto.request.PaymentRequest;
import com.okli.request_service.entity.Payment;
import jakarta.persistence.criteria.Path;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

@Component
public class PaymentSpecification {
    public static Specification<Payment> byPaymentMethod(Long paymentMethod) {
        return (root, query, cb) -> {
            if (paymentMethod == null) return cb.conjunction();
            return cb.equal(root.get("paymentMethod").get("id"), paymentMethod);
        };
    }

    public static Specification<Payment> byDateBetween(LocalDate from, LocalDate to) {
        return (root, query, cb) -> {
            if (from == null && to == null) return cb.conjunction();
            Path<LocalDate> datePath = root.get("datePayment");
            if (from != null && to != null)
                return cb.between(datePath, from, to);
            if (from != null)
                return cb.greaterThanOrEqualTo(datePath, from);
            return cb.lessThanOrEqualTo(datePath, to);
        };
    }

//    public static Specification<Payment> byEmployeeId(Long employeeId) {
//        return (root, query, cb) -> {
//            if (employeeId == null) return cb.conjunction();
//            return cb.equal(root.get("employee").get("id"), employeeId);
//        };
//    }

    public static Specification<Payment> buildSpecification(PaymentRequest request) {
        return Specification
                .where(byPaymentMethod(request.paymentMethod()))
                .and(byDateBetween(request.datePaymentFrom(), request.datePaymentTo()));
    }
}