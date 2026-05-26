package com.okli.user_service.controller;

import com.okli.user_service.dto.request.CityRequestDto;
import com.okli.user_service.dto.response.page_response.PageCityResponseDto;
import com.okli.user_service.service.CityService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class CityController {
    private final CityService cityService;

    public CityController(CityService cityService) {
        this.cityService = cityService;
    }

    @CrossOrigin(origins = "http://127.0.0.1:5500")
    @PostMapping("/cities")
    public ResponseEntity<PageCityResponseDto> getOrders(@RequestBody CityRequestDto requestDto)  {

        PageCityResponseDto pageOrderResponseDto =  cityService.getCityList(requestDto);
        return ResponseEntity.ok(pageOrderResponseDto);
    }
}
