package vn.quatangviet.backend.service.chatbot;

import java.time.Instant;

record ChatSession(String owner, Instant expires, ChatRequest criteria, java.util.List<ChatRequest> history) {}
