package vn.quatangviet.backend.service.chatbot;

import vn.quatangviet.backend.model.entity.DoiTuongNhan;

public record ChatRequest(ChatIntent intent, Integer soLuong, Long nganSach, Boolean canLogo,
                          String dipLe, DoiTuongNhan doiTuongNhan,
                          @com.fasterxml.jackson.annotation.JsonIgnore boolean above) {
    public ChatRequest(ChatIntent intent, Integer soLuong, Long nganSach, Boolean canLogo,
                       String dipLe, DoiTuongNhan doiTuongNhan) {
        this(intent, soLuong, nganSach, canLogo, dipLe, doiTuongNhan, false);
    }

    static ChatRequest only(ChatIntent intent) {
        return new ChatRequest(intent, null, null, null, null, null);
    }
}
