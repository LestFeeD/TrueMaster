package com.okli.request_service.service;

import com.okli.request_service.dto.create.ModelCreateDto;
import com.okli.request_service.dto.request.ModelRequestDto;
import com.okli.request_service.dto.request.UpdateModelDto;
import com.okli.request_service.dto.response.ModelInfoResponseDto;
import com.okli.request_service.dto.response.ModelResponseDto;
import com.okli.request_service.dto.response.page_response.PageModelResponseDto;
import com.okli.request_service.entity.Model;
import com.okli.request_service.entity.ModelOrder;
import com.okli.request_service.entity.OrderCounterparty;
import com.okli.request_service.entity.compound_key.IdModelOrder;
import com.okli.request_service.exceptions.NotFoundException;
import com.okli.request_service.mapper.ModelMapper;
import com.okli.request_service.repository.ModelOrderRepository;
import com.okli.request_service.repository.ModelRepository;
import com.okli.request_service.repository.OrderCounterpartyRepository;
import com.okli.request_service.specification.ModelSpecification;
import org.simpleframework.xml.stream.Mode;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ModelService {
    private final ModelRepository modelRepository;
    private final ModelOrderRepository modelOrderRepository;
    private final ModelMapper modelMapper;
    private final OrderCounterpartyRepository orderCounterpartyRepository;

    public ModelService(ModelRepository modelRepository, ModelOrderRepository modelOrderRepository, ModelMapper modelMapper, OrderCounterpartyRepository orderCounterpartyRepository) {
        this.modelRepository = modelRepository;
        this.modelOrderRepository = modelOrderRepository;
        this.modelMapper = modelMapper;
        this.orderCounterpartyRepository = orderCounterpartyRepository;
    }

    public PageModelResponseDto getModels(ModelRequestDto requestDto) {
        Pageable pageable = PageRequest.of(requestDto.page(), requestDto.size(), Sort.by(Sort.Direction.fromString(requestDto.sortDirection()), requestDto.sortedField()));


        Specification<Model> spec =
                ModelSpecification.modelSpecification(
                        requestDto.modelName()
                );


        Page<Model> page = modelRepository.findAll(spec, pageable);

        List<ModelInfoResponseDto> content =
                page.getContent()
                        .stream()
                        .map(modelMapper::toModel)
                        .toList();


        return new PageModelResponseDto(
                content,
                page.getNumber(),
                page.getSize(),
                page.getTotalPages(),
                page.getTotalElements()
        );
    }

    public List<ModelResponseDto> getModelByOrder(Long orderId, Long modelId) {
        List<ModelOrder> modelOrderList = modelOrderRepository.findByIdModelOrderIdOrderAndModelId(orderId, modelId);
        List<ModelResponseDto> modelAllDtoList = List.of();
        for (ModelOrder modelOrder : modelOrderList) {
            ModelResponseDto model = modelMapper.toModelAllDto(modelOrder);
            modelAllDtoList.add(model);
        }
        return modelAllDtoList;
    }


    public void deleteFromOrder(Long modelId, Long orderId) {
        IdModelOrder id = new IdModelOrder();
        id.setIdModel(modelId);
        id.setIdOrder(orderId);

        modelOrderRepository.deleteById(id);
    }

    public void update(Long modelId, UpdateModelDto dto) {
        Model model = modelRepository.findById(modelId)
                .orElseThrow(() -> new NotFoundException("Model not found by ID"));

        if(!dto.nameModel().isBlank()) {
            model.setName(dto.nameModel());
        }

        modelRepository.save(model);
    }

    public void create(ModelCreateDto dto) {
        Model model = Model.builder()
                .name(dto.name())
                .build();

        modelRepository.save(model);
    }


    public void addModelInOrder(Long modelId, Long orderId, String serialNumber) {
        Model model = modelRepository.findById(modelId)
                .orElseThrow(() -> new NotFoundException("Model not found by ID"));
        OrderCounterparty orderCounterparty = orderCounterpartyRepository.findById(orderId)
                .orElseThrow(() -> new NotFoundException("OrderCounterparty not found by ID"));

        IdModelOrder id = new IdModelOrder();
        id.setIdModel(modelId);
        id.setIdOrder(orderId);

        ModelOrder mo = new ModelOrder();
        mo.setIdModelOrder(id);
        mo.setModel(model);
        mo.setOrderCounterparty(orderCounterparty);
        mo.setSerialNumber(serialNumber);

        modelOrderRepository.save(mo);
    }

    public void delete(Long id) {
        Model model = modelRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Model not found by ID"));

        modelRepository.delete(model);
    }
}
