package vn.quatangviet.backend.model.dto.chatbot;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record ChatQuestion(
        @NotBlank(message = "Bạn muốn hỏi gì về quà tặng?")
        @Size(max = 1000, message = "Vui lòng viết câu hỏi ngắn hơn") String cauHoi,
        UUID maPhien) {}
