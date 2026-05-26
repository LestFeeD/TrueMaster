package com.okli.user_service.repository;

import com.okli.user_service.entity.Post;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface PostRepository extends JpaRepository<Post, Long> {

    @Query("""
       SELECT p FROM Post p
       WHERE p.id NOT IN (
           SELECT e.post.id FROM Employee e WHERE e.id = :employeeId
       )
       """)
    List<Post> findPostsNotAssignedToEmployee(@Param("employeeId") Long employeeId);
}
