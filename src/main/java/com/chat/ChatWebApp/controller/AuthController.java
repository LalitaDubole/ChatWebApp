package com.chat.ChatWebApp.controller;

import com.chat.ChatWebApp.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    @Autowired
    private UserService userService;

    // Register API
    @PostMapping("/register")
    public ResponseEntity<Map<String, String>> register(
            @RequestBody Map<String, String> body) {

        String username = body.get("username");
        String password = body.get("password");
        String email    = body.get("email");

        if (username == null || password == null || email == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("status", "ERROR",
                            "message", "All fields required"));
        }

        String result = userService.register(username, password, email);

        return switch (result) {
            case "SUCCESS" -> ResponseEntity.ok(
                    Map.of("status", "SUCCESS",
                            "message", "Registered successfully!"));
            case "USERNAME_TAKEN" -> ResponseEntity.badRequest()
                    .body(Map.of("status", "ERROR",
                            "message", "Username already taken!"));
            case "EMAIL_TAKEN" -> ResponseEntity.badRequest()
                    .body(Map.of("status", "ERROR",
                            "message", "Email already registered!"));
            default -> ResponseEntity.internalServerError()
                    .body(Map.of("status", "ERROR",
                            "message", "Something went wrong"));
        };
    }

    // Login API
    @PostMapping("/login")
    public ResponseEntity<Map<String, String>> login(
            @RequestBody Map<String, String> body) {

        String username = body.get("username");
        String password = body.get("password");

        if (username == null || password == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("status", "ERROR",
                            "message", "Username and password required"));
        }

        boolean success = userService.login(username, password);

        if (success) {
            return ResponseEntity.ok(
                    Map.of("status", "SUCCESS",
                            "message", "Login successful!",
                            "username", username));
        } else {
            return ResponseEntity.badRequest()
                    .body(Map.of("status", "ERROR",
                            "message", "Invalid credentials!"));
        }
    }
}