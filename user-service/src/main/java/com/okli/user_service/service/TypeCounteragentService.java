package com.okli.user_service.service;

import com.okli.user_service.dto.response.TypeCounteragentResponseDto;
import com.okli.user_service.entity.TypeCounteragent;
import com.okli.user_service.mapper.TypeCounteragentMapper;
import com.okli.user_service.repository.TypeCounteragentRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TypeCounteragentService {
    private final TypeCounteragentRepository typeCounteragentRepository;
    private final TypeCounteragentMapper typeCounteragentMapper;

    public TypeCounteragentService(TypeCounteragentRepository typeCounteragentRepository, TypeCounteragentMapper typeCounteragentMapper) {
        this.typeCounteragentRepository = typeCounteragentRepository;
        this.typeCounteragentMapper = typeCounteragentMapper;
    }

    public List<TypeCounteragentResponseDto> getTypeCounteragent() {
        List<TypeCounteragent> typeCounteragent = typeCounteragentRepository.findAll();

        List<TypeCounteragentResponseDto> dtos = typeCounteragent.stream()
                .map(typeCounteragentMapper::toTypeCounteragentDto)
                .toList();

        return dtos;
    }
}
