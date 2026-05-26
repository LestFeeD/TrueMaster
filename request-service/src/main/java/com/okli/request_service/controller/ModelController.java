package com.okli.request_service.controller;

import com.okli.request_service.dto.create.ModelCreateDto;
import com.okli.request_service.dto.request.ModelRequestDto;
import com.okli.request_service.dto.request.UpdateModelDto;
import com.okli.request_service.dto.response.ModelResponseDto;
import com.okli.request_service.dto.response.page_response.PageModelResponseDto;
import com.okli.request_service.service.ModelService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class ModelController {

    private final ModelService modelService;

    public ModelController(ModelService modelService) {
        this.modelService = modelService;
    }

    @CrossOrigin(origins = "http://127.0.0.1:5500")
    @PostMapping("/models")
    public ResponseEntity<PageModelResponseDto> getModels(@RequestBody ModelRequestDto requestDto)  {

        PageModelResponseDto models =  modelService.getModels(requestDto);
        return ResponseEntity.ok(models);
    }

    @PostMapping("/order/models")
    public ResponseEntity<List<ModelResponseDto>> getModelsByOrder(@PathVariable Long orderId, @PathVariable Long modelId)  {

        List<ModelResponseDto> models =  modelService.getModelByOrder(orderId, modelId);
        return ResponseEntity.ok(models);
    }

    @PostMapping("/model/{modelId}/{orderId}")
    public ResponseEntity<Void> createModelForOrder(@PathVariable Long modelId, @PathVariable Long orderId, @RequestParam String serialNumber) {

        modelService.addModelInOrder( modelId, orderId, serialNumber);
        return ResponseEntity.ok().build();
    }

    @CrossOrigin(origins = "http://127.0.0.1:5500")
    @PostMapping("/model")
    public ResponseEntity<Void> create( @RequestBody ModelCreateDto dto) {

        modelService.create(dto);
        return ResponseEntity.ok().build();
    }

    @CrossOrigin(origins = "http://127.0.0.1:5500")
    @PatchMapping("/models/{id}")
    public ResponseEntity<Void> updateModelName(@PathVariable Long id,  @RequestBody UpdateModelDto dto) {
        modelService.update(id, dto);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/model/{modelId}/{orderId}")
    public ResponseEntity<Void> delete(@PathVariable Long modelId, @PathVariable Long orderId) {

        modelService.deleteFromOrder(modelId, orderId);

        return ResponseEntity.ok().build();
    }

    @CrossOrigin(origins = "http://127.0.0.1:5500")
    @DeleteMapping("/model/{modelId}")
    public ResponseEntity<Void> create(@PathVariable Long modelId) {

        modelService.delete(modelId);
        return ResponseEntity.ok().build();
    }
}
