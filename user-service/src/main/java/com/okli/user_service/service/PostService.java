package com.okli.user_service.service;

import com.okli.user_service.dto.response.PostResponseDto;
import com.okli.user_service.dto.response.RoleResponseDto;
import com.okli.user_service.entity.Employee;
import com.okli.user_service.entity.Post;
import com.okli.user_service.entity.Role;
import com.okli.user_service.exceptions.NotFoundException;
import com.okli.user_service.mapper.PostMapper;
import com.okli.user_service.repository.EmployeeRepository;
import com.okli.user_service.repository.PostRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PostService {

    private final PostRepository postRepository;
    private final EmployeeRepository employeeRepository;
    private final PostMapper postMapper;

    public PostService(PostRepository postRepository, EmployeeRepository employeeRepository, PostMapper postMapper) {
        this.postRepository = postRepository;
        this.employeeRepository = employeeRepository;
        this.postMapper = postMapper;
    }

    public List<PostResponseDto> getPosts() {
        List<Post> posts = postRepository.findAll();
        return posts.stream()
                .map(postMapper::toPostDto)
                .toList();
    }

    public List<PostResponseDto> getPostsNotAssignedToEmployee(Long employeeId) {

        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new NotFoundException("Employee not found"));

        Post currentPost = employee.getPost();

        List<Post> posts;

        if (currentPost == null) {
            posts = postRepository.findAll();
        } else {
            posts = postRepository.findPostsNotAssignedToEmployee(employeeId);
        }

        return posts.stream()
                .map(postMapper::toPostDto)
                .toList();
    }

//    public void create(String name) {
//        Post post = Post.builder()
//                .roleUser(name)
//                .build();
//
//        postRepository.save(post);
//    }

    public void delete(Long id) {
        Post post = postRepository.findById(id).orElseThrow(()-> new NotFoundException("Post not found by ID"));

        postRepository.delete(post);
    }
}
