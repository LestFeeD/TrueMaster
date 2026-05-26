package com.okli.user_service.advice;

import com.okli.user_service.entity.UserVisit;
import com.okli.user_service.repository.UserVisitRepository;
import com.okli.user_service.security.MyUserDetails;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.LocalDateTime;

@Component
public class CustomAuthenticationSuccessHandler implements AuthenticationSuccessHandler {
    @Autowired
    private UserVisitRepository userVisitRepository;

    @Autowired
    private HttpServletRequest request;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request,
                                        HttpServletResponse response,
                                        Authentication authentication) throws IOException, ServletException {

        UserVisit visit = new UserVisit();
        MyUserDetails userDetails = (MyUserDetails) authentication.getPrincipal();
        visit.setUserId(userDetails.getIdUser());

        visit.setVisitTime(LocalDateTime.now());


        userVisitRepository.save(visit);

    }
}
