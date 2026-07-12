package com.chat.ChatWebApp.controller;

import com.chat.ChatWebApp.config.WebSocketEventListener;
import com.chat.ChatWebApp.model.ChatMessage;
import com.chat.ChatWebApp.model.Message;
import com.chat.ChatWebApp.service.MessageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.web.bind.annotation.*;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@RestController
@CrossOrigin(origins = "*")
public class ChatController {

    @Autowired
    private MessageService messageService;

    @Autowired
    private WebSocketEventListener eventListener;

    @Autowired
    private SimpMessageSendingOperations messagingTemplate;

    @MessageMapping("/chat.sendMessage")
    public void sendMessage(@Payload ChatMessage chatMessage) {
        try {
            messageService.saveMessage(
                    chatMessage.getSender(),
                    chatMessage.getContent());
        } catch (Exception e) {
            System.err.println("[DB] Save failed: " + e.getMessage());
        }

        chatMessage.setTime(LocalTime.now()
                .format(DateTimeFormatter.ofPattern("hh:mm a")));
        chatMessage.setType("CHAT");

        System.out.println("[CHAT] Broadcasting: "
                + chatMessage.getSender()
                + " -> " + chatMessage.getContent());

        messagingTemplate.convertAndSend("/topic/public", chatMessage);
    }

    @MessageMapping("/chat.addUser")
    public void addUser(
            @Payload ChatMessage chatMessage,
            SimpMessageHeaderAccessor headerAccessor) {

        headerAccessor.getSessionAttributes()
                .put("username", chatMessage.getSender());

        WebSocketEventListener.onlineUsers
                .add(chatMessage.getSender());

        chatMessage.setType("JOIN");
        chatMessage.setContent(chatMessage.getSender()
                + " joined the chat! 👋");
        chatMessage.setTime(LocalTime.now()
                .format(DateTimeFormatter.ofPattern("hh:mm a")));

        messagingTemplate.convertAndSend("/topic/public", chatMessage);
        eventListener.broadcastOnlineUsers();
    }

    @MessageMapping("/chat.removeUser")
    public void removeUser(
            @Payload ChatMessage chatMessage,
            SimpMessageHeaderAccessor headerAccessor) {

        WebSocketEventListener.onlineUsers
                .remove(chatMessage.getSender());

        chatMessage.setType("LEAVE");
        chatMessage.setContent(chatMessage.getSender()
                + " left the chat.");
        chatMessage.setTime(LocalTime.now()
                .format(DateTimeFormatter.ofPattern("hh:mm a")));

        messagingTemplate.convertAndSend("/topic/public", chatMessage);
        eventListener.broadcastOnlineUsers();
    }
    // ── Typing indicator ──────────────────────────────────────
    @MessageMapping("/chat.typing")
    public void typing(@Payload ChatMessage chatMessage) {
        chatMessage.setType("TYPING");
        messagingTemplate.convertAndSend("/topic/public", chatMessage);
    }

    @MessageMapping("/chat.stopTyping")
    public void stopTyping(@Payload ChatMessage chatMessage) {
        chatMessage.setType("STOP_TYPING");
        messagingTemplate.convertAndSend("/topic/public", chatMessage);
    }

    // ── Message Reaction ──────────────────────────────────────
    @MessageMapping("/chat.reaction")
    public void reaction(@Payload ChatMessage chatMessage) {
        chatMessage.setType("REACTION");
        messagingTemplate.convertAndSend("/topic/public", chatMessage);
    }

    // ── Delete Message ────────────────────────────────────────
    @MessageMapping("/chat.delete")
    public void deleteMessage(@Payload ChatMessage chatMessage) {
        try {
            if (chatMessage.getMessageId() != null) {
                messageService.deleteMessage(
                        Long.parseLong(chatMessage.getMessageId()),
                        chatMessage.getSender());
            }
        } catch (Exception e) {
            System.err.println("Delete error: " + e.getMessage());
        }
        chatMessage.setType("DELETE");
        messagingTemplate.convertAndSend("/topic/public", chatMessage);
    }

    @GetMapping("/api/messages")
    public List<Message> getChatHistory() {
        return messageService.getChatHistory();
    }
}