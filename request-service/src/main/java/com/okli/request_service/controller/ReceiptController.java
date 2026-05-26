package com.okli.request_service.controller;

import com.okli.request_service.dto.document.ReceiptData;
import com.okli.request_service.dto.request.DocumentGenerateRequest;
import com.okli.request_service.dto.request.PreviewMultipleRequest;
import com.okli.request_service.dto.request.PreviewRequest;
import com.okli.request_service.service.PdfService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@CrossOrigin(origins = "http://127.0.0.1:5500")
@RequestMapping("/document")
public class ReceiptController {

    private final PdfService pdfService;

    public ReceiptController(PdfService pdfService) {
        this.pdfService = pdfService;
    }

    @PostMapping("/preview-multi")
    public ResponseEntity<byte[]> previewMultipleDocuments(@RequestBody PreviewMultipleRequest request) {
        try {
            byte[] pdf = pdfService.generatePreviewForOrder(request.orderId(), request.documentTypes());
            return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF).body(pdf);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    @PostMapping("/preview")
    public ResponseEntity<byte[]> previewDocument(@RequestBody PreviewRequest request) {
        try {
            byte[] pdf = pdfService.generateSingleDocument(request.orderId(), request.documentType());
            return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF).body(pdf);
        } catch (Exception e) {
            e.printStackTrace(); // или logger.error
            return ResponseEntity.internalServerError().build();
        }
    }

    @PostMapping("/generate")
    public ResponseEntity<byte[]> generateReceipt(@RequestBody DocumentGenerateRequest request) {
        try {
            byte[] pdf = pdfService.generateDocuments(request.orderIds(), request.documentTypes());
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=receipts.pdf")
                    .contentType(MediaType.APPLICATION_PDF)
                    .body(pdf);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }
}
