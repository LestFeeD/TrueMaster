package com.okli.user_service.controller;

import com.okli.user_service.dto.response.PostResponseDto;
import com.okli.user_service.dto.response.RoleResponseDto;
import com.okli.user_service.service.PostService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "http://127.0.0.1:5500")
@RestController
public class PostController {
    private final PostService postService;

    public PostController(PostService postService) {
        this.postService = postService;
    }


    @GetMapping("/posts")
    public ResponseEntity<List<PostResponseDto>> getPosts() {
        List<PostResponseDto> responseDtos = postService.getPosts();
        return ResponseEntity.ok(responseDtos);
    }

    @PostMapping("/post/employee/{employeeId}")
    public ResponseEntity<List<PostResponseDto>> getPostsNotAssignedToEmployee(@PathVariable Long employeeId)  {

        List<PostResponseDto> postResponseDtos =  postService.getPostsNotAssignedToEmployee(employeeId);
        return ResponseEntity.ok(postResponseDtos);
    }

}
