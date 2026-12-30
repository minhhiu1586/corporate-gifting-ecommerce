package vn.quatangviet.backend.model.dto.checkout;

import com.fasterxml.jackson.annotation.JsonInclude;
import vn.quatangviet.backend.model.entity.BanNhapDatHang;

import java.time.LocalDateTime;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record DraftResponse(boolean coBanNhap, String phienBan, LocalDateTime ngayCapNhat,
                            LocalDateTime hetHanLuc, CheckoutDraftData duLieu, DraftReview kiemTra) {

    public static DraftResponse empty() {
        return new DraftResponse(false, null, null, null, null, null);
    }

    public static DraftResponse from(BanNhapDatHang draft, DraftReview review) {
        return new DraftResponse(true, draft.getPhienBan(), draft.getNgayCapNhat(),
                draft.getHetHanLuc(), draft.getDuLieu().form(), review);
    }
}
