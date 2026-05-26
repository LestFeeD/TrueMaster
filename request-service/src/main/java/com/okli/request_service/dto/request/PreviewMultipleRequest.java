package com.okli.request_service.dto.request;

import java.util.List;

public record PreviewMultipleRequest(Long orderId, List<String> documentTypes) {}

