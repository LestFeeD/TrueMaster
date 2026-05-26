package com.okli.user_service.service;

import com.okli.user_service.dto.request.CityRequestDto;
import com.okli.user_service.dto.response.CityResponseDto;
import com.okli.user_service.dto.response.EmployeeListResponseDto;
import com.okli.user_service.dto.response.page_response.PageCityResponseDto;
import com.okli.user_service.dto.response.page_response.PageEmployeeResponseDto;
import com.okli.user_service.entity.City;
import com.okli.user_service.entity.Employee;
import com.okli.user_service.mapper.CityMapper;
import com.okli.user_service.repository.CityRepository;
import com.okli.user_service.specification.CitySpecification;
import com.okli.user_service.specification.EmployeeSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CityService {
    private final CityRepository cityRepository;
    private final CityMapper cityMapper;

    public CityService(CityRepository cityRepository, CityMapper cityMapper) {
        this.cityRepository = cityRepository;
        this.cityMapper = cityMapper;
    }

    public PageCityResponseDto getCityList(CityRequestDto requestDto) {
        Pageable pageable = PageRequest.of(requestDto.page(), requestDto.size(), Sort.by(Sort.Direction.fromString(requestDto.sortDirection()), requestDto.sortedField()));

        Specification<City> spec =
                CitySpecification.citySpecification(
                        requestDto.name()
                );

        Page<City> page =
                cityRepository.findAll(
                        spec,
                        pageable
                );

        List<CityResponseDto> content =
                page.getContent()
                        .stream()
                        .map(cityMapper::toCityDto)
                        .toList();


        return new PageCityResponseDto(
                content,
                page.getNumber(),
                page.getSize(),
                page.getTotalPages(),
                page.getTotalElements()
        );
    }

    @Transactional
    public City findOrCreate(String name) {
        String normalized = name.trim();

        return cityRepository.findByNameIgnoreCase(normalized)
                .orElseGet(() -> {

                    City city = new City();
                    city.setName(normalized);

                    return cityRepository.save(city);
                });
    }
}
