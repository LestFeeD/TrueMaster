package com.okli.request_service.controller;


import com.okli.request_service.dto.response.DirectionResponseDto;
import com.okli.request_service.service.DirectionWorkService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class DirectionWorkController {
    public final DirectionWorkService directionWorkService;

    public DirectionWorkController(DirectionWorkService directionWorkService) {
        this.directionWorkService = directionWorkService;
    }

    @GetMapping("/directions")
    public ResponseEntity<List<DirectionResponseDto>> getDirections(@RequestParam String name, @RequestParam Integer limit)  {

        List<DirectionResponseDto> directionResponseDto =  directionWorkService.getDirectionWorkList(name, limit);
        return ResponseEntity.ok(directionResponseDto);
    }

    //TODO:Создание http
    @PostMapping("/direction")
    public ResponseEntity<Void> create(@RequestParam String name) {

        directionWorkService.create( name);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/direction/{directionId}")
    public ResponseEntity<Void> delete(@PathVariable("directionId") Long directionId) {

        directionWorkService.delete(directionId);

        return ResponseEntity.ok().build();
    }
}
