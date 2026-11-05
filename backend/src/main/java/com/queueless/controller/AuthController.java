package com.queueless.controller;

import com.queueless.entity.User;
import com.queueless.exception.ResourceNotFoundException;
import com.queueless.repository.UserRepository;
import com.queueless.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AuthController {

    public record RegisterRequest(String name, String email, String password) {}
    public record MeResponse(String name, String email, String role) {}

    private final UserService userService;
    private final UserRepository userRepository;

    public AuthController(UserService userService, UserRepository userRepository) {
        this.userService = userService;
        this.userRepository = userRepository;
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public void register(@RequestBody RegisterRequest req) {
        userService.registerStudent(req.name(), req.email(), req.password());
    }

    /** Used by the React app to check credentials and learn the user's role. */
    @GetMapping("/me")
    public MeResponse me(Authentication auth) {
        User u = userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return new MeResponse(u.getName(), u.getEmail(), u.getRole().name());
    }
}
