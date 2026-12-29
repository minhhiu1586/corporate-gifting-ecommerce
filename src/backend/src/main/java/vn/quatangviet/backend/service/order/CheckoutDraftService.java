package vn.quatangviet.backend.service.order;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.checkout.DraftResponse;
import vn.quatangviet.backend.model.dto.checkout.SaveDraftRequest;
import vn.quatangviet.backend.model.entity.BanNhapDatHang;
import vn.quatangviet.backend.model.entity.DraftCartItem;
import vn.quatangviet.backend.model.entity.DraftSnapshot;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.order.BanNhapDatHangRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Objects;

@Service
@Transactional
public class CheckoutDraftService {

    private final NguoiDungRepository users;
    private final BanNhapDatHangRepository drafts;
    private final MucGioHangRepository cart;
    private final DraftReviewer reviewer;

    public CheckoutDraftService(NguoiDungRepository users, BanNhapDatHangRepository drafts,
                                MucGioHangRepository cart, DraftReviewer reviewer) {
        this.users = users;
        this.drafts = drafts;
        this.cart = cart;
        this.reviewer = reviewer;
    }

    @Transactional(readOnly = true)
    public DraftResponse get(Long userId) {
        var draft = drafts.findById(userId).orElse(null);
        if (draft == null || draft.isExpired(LocalDateTime.now())) {
            return DraftResponse.empty();
        }
        var items = cart.findByNguoiDung_MaNguoiDungOrderByMaMucGioHangAsc(userId);
        return DraftResponse.from(draft, reviewer.review(userId, draft.getDuLieu(), items));
    }

    public DraftResponse save(Long userId, SaveDraftRequest request) {
        var user = lockOwner(userId);
        var draft = drafts.findLockedByMaNguoiDung(userId).orElseGet(() -> new BanNhapDatHang(user));
        var now = LocalDateTime.now().truncatedTo(ChronoUnit.MICROS);
        boolean active = draft.getPhienBan() != null && !draft.isExpired(now);
        checkVersion(active ? draft.getPhienBan() : null, request.phienBan());
        if (active && draft.getDuLieu().form().equals(request.duLieu())) {
            return DraftResponse.from(draft, null);
        }

        var items = cart.findByNguoiDung_MaNguoiDungOrderByMaMucGioHangAsc(userId);
        if (!active && items.isEmpty()) {
            throw new AppException(ErrorCode.CART_EMPTY);
        }
        draft.update(new DraftSnapshot(request.duLieu(), DraftCartItem.snapshot(items)), now);
        drafts.save(draft);
        return DraftResponse.from(draft, null);
    }

    public void discard(Long userId, String version) {
        lockOwner(userId);
        var draft = drafts.findLockedByMaNguoiDung(userId);
        if (draft.isPresent()) {
            checkVersion(draft.get().getPhienBan(), version);
            drafts.delete(draft.get());
        }
    }

    @Scheduled(cron = "0 */15 * * * *")
    public void removeExpired() {
        drafts.deleteExpired(LocalDateTime.now());
    }

    private NguoiDung lockOwner(Long userId) {
        return users.findLockedByMaNguoiDung(userId)
                .orElseThrow(() -> new AppException(ErrorCode.SESSION_USER_NOT_FOUND));
    }

    private void checkVersion(String current, String requested) {
        if (!Objects.equals(current, requested)) {
            throw new AppException(ErrorCode.DRAFT_CONFLICT);
        }
    }
}
