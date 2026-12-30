package vn.quatangviet.backend.controller.chatbot;

import io.swagger.v3.oas.annotations.Operation;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import vn.quatangviet.backend.model.dto.chatbot.ChatAnswer;
import vn.quatangviet.backend.model.dto.chatbot.ChatQuestion;
import vn.quatangviet.backend.model.dto.common.ApiResponse;
import vn.quatangviet.backend.service.chatbot.ChatService;

@RestController
public class ChatController {
    private final ChatService service;

    public ChatController(ChatService service) {
        this.service = service;
    }

    @Operation(tags = "Tư vấn quà", summary = "Hỏi về quà và cách mua hàng",
            description = "Không nhập thông tin cá nhân. Gửi maPhien mới nhất để tiếp tục trong 30 phút.")
    @PostMapping("/api/v1/chatbot")
    public ResponseEntity<ApiResponse<ChatAnswer>> ask(@Valid @RequestBody ChatQuestion input,
                                                        Authentication auth, HttpServletRequest request) {
        Long user = auth != null && auth.getPrincipal() instanceof Long id ? id : null;
        ChatAnswer answer = service.ask(input, user, request.getRemoteAddr());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ApiResponse.ok(answer, "Đã xử lý câu hỏi của bạn"));
    }
}
