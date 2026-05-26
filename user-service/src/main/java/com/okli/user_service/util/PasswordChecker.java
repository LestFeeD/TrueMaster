package com.okli.user_service.util;

import at.favre.lib.crypto.bcrypt.BCrypt;
import org.jspecify.annotations.Nullable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class PasswordChecker implements PasswordEncoder {
    private final BCrypt.Hasher hasher = BCrypt.withDefaults();
    private final BCrypt.Verifyer verifier = BCrypt.verifyer();

    @Override
    public String encode(CharSequence rawPassword) {
        if (rawPassword == null) {
            throw new IllegalArgumentException("Password cannot be null");
        }

        return hasher.hashToString(12, rawPassword.toString().toCharArray());

    }

    @Override
    public boolean matches( CharSequence rawPassword, String encodedPassword) {

        if (rawPassword == null || encodedPassword == null) {
            return false;
        }

        BCrypt.Result result = verifier.verify(rawPassword.toString().toCharArray(), encodedPassword);
        return result.verified;
    }

    @Override
    public boolean upgradeEncoding( String encodedPassword) {
        return PasswordEncoder.super.upgradeEncoding(encodedPassword);
    }
}
