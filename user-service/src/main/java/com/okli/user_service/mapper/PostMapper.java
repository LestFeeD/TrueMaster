package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.PostResponseDto;
import com.okli.user_service.entity.Post;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface PostMapper {

    PostResponseDto toPostDto(Post post);

}
