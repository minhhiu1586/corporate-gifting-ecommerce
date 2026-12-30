package vn.quatangviet.backend.model.dto.chatbot;

import vn.quatangviet.backend.model.dto.catalog.GiftRecommendation;
import vn.quatangviet.backend.service.chatbot.ChatRequest;
import java.util.List;
import java.util.UUID;

public record ChatAnswer(UUID maPhien, ChatRequest tieuChi, String traLoi, List<GiftRecommendation> goiY) {}
