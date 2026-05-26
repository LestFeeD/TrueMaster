package com.okli.request_service.controller;

import com.okli.request_service.dto.create.PaymentCreateDto;
import com.okli.request_service.dto.request.ModelRequestDto;
import com.okli.request_service.dto.request.PaymentRequest;
import com.okli.request_service.dto.response.PaymentResponseDto;
import com.okli.request_service.dto.response.StatisticsResponse;
import com.okli.request_service.dto.response.page_response.PageModelResponseDto;
import com.okli.request_service.dto.response.page_response.PagePaymentResponseDto;
import com.okli.request_service.dto.response.stats.DashboardResponse;
import com.okli.request_service.dto.update.PaymentUpdateDto;
import com.okli.request_service.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class PaymentController {

    public final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping("/payments")
    public ResponseEntity<List<PaymentResponseDto>> getPaymentMethods()  {

        List<PaymentResponseDto> payments =  paymentService.getPaymentMethods();
        return ResponseEntity.ok(payments);
    }

    @CrossOrigin(origins = "http://127.0.0.1:5500")
    @PostMapping("/payments")
    public ResponseEntity<PagePaymentResponseDto> getModels(@RequestBody PaymentRequest request)  {

        PagePaymentResponseDto payments =  paymentService.getPayments(request);
        return ResponseEntity.ok(payments);
    }

    @PostMapping("/payment/{orderId}")
    public ResponseEntity<Void> create(@PathVariable("orderId") Long orderId, @RequestBody PaymentCreateDto dto) {

        paymentService.addNewPayment(orderId, dto);
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/payment/{paymentId}")
    public ResponseEntity<Void> update(@PathVariable("paymentId") Long paymentId, @RequestBody PaymentUpdateDto dto) {

        paymentService.updatePayment(paymentId, dto);

        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/payment/{paymentId}")
    public ResponseEntity<Void> delete(@PathVariable("paymentId") Long paymentId) {

        paymentService.deletePayment(paymentId);

        return ResponseEntity.ok().build();
    }

    @GetMapping("/dashboard")
    public ResponseEntity<StatisticsResponse> getDashboardStats(
            @RequestParam(required = false) LocalDate startDate,
            @RequestParam(required = false) LocalDate endDate) {
        StatisticsResponse stats = paymentService.getStatistics(startDate, endDate);
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/dashboard-stats")
    public ResponseEntity<DashboardResponse> getDashboard() {
        return ResponseEntity.ok(paymentService.getDashboardData());
    }
}
