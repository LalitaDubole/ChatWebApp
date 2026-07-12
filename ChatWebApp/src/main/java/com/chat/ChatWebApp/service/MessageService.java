package com.chat.ChatWebApp.service;

import com.chat.ChatWebApp.model.Message;
import com.chat.ChatWebApp.repository.MessageRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class MessageService {

    @Autowired
    private MessageRepository messageRepository;

    public Message saveMessage(String sender, String content) {
        try {
            Message message = new Message();
            message.setSender(sender);
            message.setContent(content);
            message.setSentAt(LocalDateTime.now());
            return messageRepository.save(message);
        } catch (Exception e) {
            System.err.println("[DB] Save message error: " + e.getMessage());
            return null;
        }
    }

    public List<Message> getChatHistory() {
        try {
            return messageRepository.findTop50ByOrderBySentAtAsc();
        } catch (Exception e) {
            System.err.println("[DB] History error: " + e.getMessage());
            return new ArrayList<>();
        }
    }
    public void deleteMessage(Long messageId, String sender) {
        try {
            messageRepository.findById(messageId).ifPresent(msg -> {
                if (msg.getSender().equals(sender)) {
                    messageRepository.delete(msg);
                }
            });
        } catch (Exception e) {
            System.err.println("Delete error: " + e.getMessage());
        }
    }
}