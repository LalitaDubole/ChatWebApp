package com.chat.ChatWebApp.service;

import com.chat.ChatWebApp.model.User;
import com.chat.ChatWebApp.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    // Register new user
    public String register(String username, String password, String email) {
        if (userRepository.existsByUsername(username)) {
            return "USERNAME_TAKEN";
        }
        if (userRepository.existsByEmail(email)) {
            return "EMAIL_TAKEN";
        }
        User user = new User();
        user.setUsername(username);
        user.setPassword(password);
        user.setEmail(email);
        userRepository.save(user);
        return "SUCCESS";
    }

    // Login user
    public boolean login(String username, String password) {
        Optional<User> user = userRepository.findByUsername(username);
        if (user.isPresent() && user.get().getPassword().equals(password)) {
            // Update last login
            user.get().setLastLogin(LocalDateTime.now());
            userRepository.save(user.get());
            return true;
        }
        return false;
    }

    // Check if user exists
    public boolean userExists(String username) {
        return userRepository.existsByUsername(username);
    }
}