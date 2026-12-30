package vn.quatangviet.backend.service.chatbot;

import vn.quatangviet.backend.model.entity.DoiTuongNhan;

public record ChatRequest(ChatIntent intent, Integer soLuong, Long nganSach, Boolean canLogo,
                          String dipLe, DoiTuongNhan doiTuongNhan) {
    static ChatRequest only(ChatIntent intent) {
        return new ChatRequest(intent, null, null, null, null, null);
    }
}
