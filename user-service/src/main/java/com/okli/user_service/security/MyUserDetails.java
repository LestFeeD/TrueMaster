package com.okli.user_service.security;

import com.okli.user_service.entity.Employee;
import lombok.Getter;
import lombok.Setter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.Collections;
import java.util.List;

@Getter
@Setter
public class MyUserDetails implements UserDetails {

    private Long idUser;
    private String email;
    private String password;
    private String fullName;
    private Collection<GrantedAuthority> authorities;

    public MyUserDetails(Long idUser, String email, String password, String fullName, Collection<GrantedAuthority> authorities) {
        this.idUser = idUser;
        this.email = email;
        this.password = password;
        this.fullName = fullName;
        this.authorities = authorities;
    }
    public static MyUserDetails buildUserDetails(Employee user) {
        GrantedAuthority authority = new SimpleGrantedAuthority(user.getPost().getName().name());
        List<GrantedAuthority> authorities = Collections.singletonList(authority);

        String fullName = user.getName() + " " + user.getSurname();


        return new MyUserDetails(
                user.getId(),
                user.getEmail(),
                user.getPassword(),
                fullName,
                authorities);

    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return authorities;
    }

    @Override
    public String getPassword() {
        return password;
    }

    public String getFullName() { return fullName; }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return true;
    }
}
