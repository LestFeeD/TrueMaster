package com.okli.request_service.service;

import com.okli.request_service.dto.create.WorkTemplateCreateDto;
import com.okli.request_service.dto.request.WorkTemplateRequestDto;
import com.okli.request_service.dto.response.WorkTemplatesResponseDto;
import com.okli.request_service.dto.response.page_response.PageWorkTemplateResponseDto;
import com.okli.request_service.dto.update.WorkTemplateUpdateDto;
import com.okli.request_service.entity.DirectionWork;
import com.okli.request_service.entity.WorkTemplate;
import com.okli.request_service.exceptions.NotFoundException;
import com.okli.request_service.mapper.WorkTemplateMapper;
import com.okli.request_service.repository.DirectionWorkRepository;
import com.okli.request_service.repository.WorkTemplateRepository;
import com.okli.request_service.specification.WorkTemplateSpecification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.util.List;

//TODO: WorkTemplate может быть расширить позже
@Service
public class WorkTemplateService {

    private final WorkTemplateRepository workTemplateRepository;
    private final DirectionWorkRepository directionWorkRepository;
    private final WorkTemplateMapper workTemplateMapper;

    public WorkTemplateService(WorkTemplateRepository workTemplateRepository,  DirectionWorkRepository directionWorkRepository, WorkTemplateMapper workTemplateMapper) {
        this.workTemplateRepository = workTemplateRepository;
        this.directionWorkRepository = directionWorkRepository;
        this.workTemplateMapper = workTemplateMapper;
    }

    public PageWorkTemplateResponseDto getWorkTemplate(WorkTemplateRequestDto requestDto) {
        Pageable pageable = PageRequest.of(requestDto.page(), requestDto.size(), Sort.by(Sort.Direction.fromString(requestDto.sortDirection()), requestDto.sortedField()));

        Specification<WorkTemplate> spec =
                WorkTemplateSpecification.workTemplateSpecification(
                        requestDto.name(),
                        requestDto.directionId()
                );

        Page<WorkTemplate> page =
                workTemplateRepository.findAll(
                        spec,
                        pageable
                );

        List<WorkTemplatesResponseDto> content =
                page.getContent()
                        .stream()
                        .map(workTemplateMapper::toWorkTemplatesDto)
                        .toList();


        return new PageWorkTemplateResponseDto(
                content,
                page.getNumber(),
                page.getSize(),
                page.getTotalPages(),
                page.getTotalElements()
        );
    }

    public WorkTemplatesResponseDto getWorkTemplateById(Long id) {
        WorkTemplate workTemplate = workTemplateRepository.findById(id).orElseThrow(() -> new NotFoundException("WorkTemplate not found by ID"));

        return  workTemplateMapper.toWorkTemplatesDto(workTemplate);
    }

    public void create(WorkTemplateCreateDto createDto) {

        if (workTemplateRepository.existsByNameIgnoreCase(createDto.name().trim())) {
            throw new IllegalStateException("WorkTemplate with this name already exists");
        }

        DirectionWork directionWork = directionWorkRepository.findById(createDto.directionWorkId()).orElseThrow(() -> new NotFoundException("DirectionWork not found by ID"));

        WorkTemplate workTemplate = WorkTemplate.builder()
                .directionWork(directionWork)
                .name(createDto.name())
                .basePrice(createDto.basePrice())
                .build();

        workTemplateRepository.save(workTemplate);
    }

    public void update(WorkTemplateUpdateDto updateDto, Long workTemplateId) {
        WorkTemplate workTemplate = workTemplateRepository.findById(workTemplateId).orElseThrow(() -> new NotFoundException("WorkTemplate not found by ID"));

        if(updateDto.directionWorkId() != null) {
            DirectionWork directionWork = directionWorkRepository.findById(updateDto.directionWorkId()).orElseThrow(() -> new NotFoundException("DirectionWork not found by ID"));
            workTemplate.setDirectionWork(directionWork);
        }

        if(updateDto.name() != null) {
            if (workTemplateRepository.existsByNameIgnoreCase(updateDto.name().trim())) {
                throw new IllegalStateException("WorkTemplate with this name already exists");
            }
            workTemplate.setName(updateDto.name());
        }

        if(updateDto.basePrice() != null) {
            workTemplate.setBasePrice(updateDto.basePrice());
        }

        workTemplateRepository.save(workTemplate);
    }
}
