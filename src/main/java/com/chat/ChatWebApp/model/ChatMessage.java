package com.chat.ChatWebApp.model;

import lombok.Data;

@Data
public class ChatMessage {
    private String type;     // CHAT, JOIN, LEAVE, TYPING, STOP_TYPING, REACTION, DELETE
    private String sender;
    private String content;
    private String time;
    private String messageId;  // delete/reaction
    private String reaction;   // emoji reaction
}