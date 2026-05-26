package com.okli.request_service.dto.request;

import java.util.List;

public record DocumentGenerateRequest(List<Long> orderIds, List<String> documentTypes) {
}
