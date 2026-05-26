package com.okli.request_service.security.filter;

import com.okli.request_service.security.JwtUserDetails;
import com.okli.request_service.security.JwtUtils;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.springframework.context.annotation.Lazy;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.stream.Collectors;

@Component
public class JwtFilter extends OncePerRequestFilter {
    Logger logger = org.slf4j.LoggerFactory.getLogger(JwtFilter.class);

    private final JwtUtils jwtUtils;


    public JwtFilter(JwtUtils jwtUtils) {
        this.jwtUtils = jwtUtils;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        try {
            String jwt = parseJwt(request);
            if (StringUtils.hasText(jwt) && jwtUtils.validateToken(jwt)) {
                Claims claims = jwtUtils.getClaims(jwt);

                Long userId = claims.get("id", Long.class);
                String email = claims.getSubject();
                String fullName = claims.get("name", String.class);

                // Безопасное извлечение списка ролей
                List<String> roles = new ArrayList<>();
                Object rolesObj = claims.get("role");
                if (rolesObj instanceof List) {
                    for (Object item : (List<?>) rolesObj) {
                        if (item instanceof String) {
                            roles.add((String) item);
                        } else if (item instanceof LinkedHashMap) {
                            // Если роль хранилась как объект с полем authority
                            Object authority = ((LinkedHashMap<?, ?>) item).get("authority");
                            if (authority != null) roles.add(authority.toString());
                        } else if (item != null) {
                            roles.add(item.toString());
                        }
                    }
                } else if (rolesObj instanceof String) {
                    roles.add((String) rolesObj);
                }

                Collection<GrantedAuthority> authorities = roles.stream()
                        .map(SimpleGrantedAuthority::new)
                        .collect(Collectors.toList());

                JwtUserDetails userDetails = new JwtUserDetails(userId, email, fullName, authorities);
                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(userDetails, jwt, authorities);
                SecurityContextHolder.getContext().setAuthentication(authentication);
            }
        } catch (JwtException e) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.getWriter().write("Invalid JWT token");
            return;
        }
        chain.doFilter(request, response);
    }

    private String parseJwt(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (StringUtils.hasText(header) && header.startsWith("Bearer ")) {
            return header.substring(7);
        }
        return null;
    }
}