package com.chat.ChatWebApp.config;

import com.chat.ChatWebApp.model.ChatMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class WebSocketEventListener {

    @Autowired
    private SimpMessageSendingOperations messagingTemplate;

    public static Set<String> onlineUsers = ConcurrentHashMap.newKeySet();

    @EventListener
    public void handleWebSocketConnectListener(SessionConnectedEvent event) {
        System.out.println("New WebSocket connection!");
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        StompHeaderAccessor headerAccessor =
                StompHeaderAccessor.wrap(event.getMessage());

        String username = (String) headerAccessor
                .getSessionAttributes().get("username");

        if (username != null) {
            onlineUsers.remove(username);
            System.out.println("User disconnected: " + username);

            ChatMessage chatMessage = new ChatMessage();
            chatMessage.setType("LEAVE");
            chatMessage.setSender(username);
            chatMessage.setContent(username + " left the chat.");
            chatMessage.setTime(LocalTime.now()
                    .format(DateTimeFormatter.ofPattern("hh:mm a")));

            messagingTemplate.convertAndSend("/topic/public", chatMessage);
            broadcastOnlineUsers();
        }
    }

    public void broadcastOnlineUsers() {
        ChatMessage updateMsg = new ChatMessage();
        updateMsg.setType("ONLINE_USERS");
        updateMsg.setContent(String.join(",", onlineUsers));
        messagingTemplate.convertAndSend("/topic/public", updateMsg);
    }
}