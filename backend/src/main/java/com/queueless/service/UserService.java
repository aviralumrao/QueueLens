package com.queueless.service;

import com.queueless.entity.Role;
import com.queueless.entity.User;
import com.queueless.exception.BusinessRuleException;
import com.queueless.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder encoder;

    public UserService(UserRepository userRepository, PasswordEncoder encoder) {
        this.userRepository = userRepository;
        this.encoder = encoder;
    }

    /** Self-registration always creates a STUDENT. Admins are created by seeding or directly in the database. */
    @Transactional
    public void registerStudent(String name, String email, String password) {
        if (name == null || name.isBlank()) throw new BusinessRuleException("Enter your name");
        if (email == null || !email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$"))
            throw new BusinessRuleException("Enter a valid email address");
        if (password == null || password.length() < 6)
            throw new BusinessRuleException("Password must be at least 6 characters");
        String normalized = email.trim().toLowerCase();
        if (userRepository.findByEmail(normalized).isPresent())
            throw new BusinessRuleException("An account with this email already exists");
        userRepository.save(new User(name.trim(), normalized, encoder.encode(password), Role.STUDENT));
    }
}
