package com.okli.user_service.controller;

import com.okli.user_service.dto.response.TypeCounteragentResponseDto;
import com.okli.user_service.service.TypeCounteragentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class TypeCounteragentController {
    private final TypeCounteragentService typeCounteragentService;

    public TypeCounteragentController(TypeCounteragentService typeCounteragentService) {
        this.typeCounteragentService = typeCounteragentService;
    }

    @GetMapping("/types")
    public ResponseEntity<List<TypeCounteragentResponseDto>> getTypeCounteragent()  {

        List<TypeCounteragentResponseDto> counteragentResponseDtoList =  typeCounteragentService.getTypeCounteragent();
        return ResponseEntity.ok(counteragentResponseDtoList);
    }
}
