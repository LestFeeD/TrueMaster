package com.okli.request_service.service;

import com.okli.request_service.dto.response.DirectionResponseDto;
import com.okli.request_service.entity.DirectionWork;
import com.okli.request_service.exceptions.NotFoundException;
import com.okli.request_service.mapper.DirectionMapper;
import com.okli.request_service.repository.DirectionWorkRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class DirectionWorkService {
    private final DirectionWorkRepository directionWorkRepository;
    private final DirectionMapper directionMapper;

    public DirectionWorkService(DirectionWorkRepository directionWorkRepository, DirectionMapper directionMapper) {
        this.directionWorkRepository = directionWorkRepository;
        this.directionMapper = directionMapper;
    }

    public List<DirectionResponseDto> getDirectionWorkList(String name, Integer limit){
        if (limit == null || limit <= 0) {
            limit = 3;
        }

        Pageable pageable = PageRequest.of(0, limit);

        Page<DirectionWork> page;

        if (name == null || name.isBlank()) {
            page = directionWorkRepository.findAll(pageable);
        } else {
            page = directionWorkRepository.findByNameContainingIgnoreCase(name, pageable);
        }

        return page.getContent()
                .stream()
                .map(directionMapper::toDirectionDto)
                .toList();
    }

    public Long create(String name) {

        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Name cannot be empty");
        }

        if (directionWorkRepository.existsByNameIgnoreCase(name.trim())) {
            throw new IllegalStateException("WorkTemplate with this name already exists");
        }

        DirectionWork directionWork = DirectionWork.builder()
                .name(name)
                .build();

        directionWork =  directionWorkRepository.save(directionWork);
        return directionWork.getId();
    }

    public void delete(Long id) {
        DirectionWork directionWork = directionWorkRepository.findById(id).orElseThrow(() -> new NotFoundException("DirectionWork not found by ID"));

        directionWorkRepository.delete(directionWork);
    }
}
