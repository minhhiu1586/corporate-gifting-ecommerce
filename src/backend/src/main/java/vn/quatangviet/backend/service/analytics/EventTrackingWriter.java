package vn.quatangviet.backend.service.analytics;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.analytics.EventTrackRequest;
import vn.quatangviet.backend.model.dto.analytics.EventTrackResponse;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.NhatKyHanhVi;
import vn.quatangviet.backend.repository.analytics.NhatKyHanhViRepository;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

import static vn.quatangviet.backend.service.analytics.TrackingValues.invalid;

/** Separate transactional bean: the outer session mutex remains held until commit completes. */
@Service
public class EventTrackingWriter {
    private static final Set<String> PRODUCT_EVENTS = Set.of("product_view", "open_editor", "add_to_cart");
    private final NhatKyHanhViRepository events;
    private final NguoiDungRepository users;
    private final HopQuaRepository products;
    private final Clock clock;

    public EventTrackingWriter(NhatKyHanhViRepository events, NguoiDungRepository users,
            HopQuaRepository products, @Qualifier("analyticsClock") Clock clock) {
        this.events = events;
        this.users = users;
        this.products = products;
        this.clock = clock;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public EventTrackResponse write(EventTrackRequest request, Long userId, String ipHash, String userAgent) {
        String path = TrackingValues.path(request.duongDanTrang());
        String source = TrackingValues.campaignValue(request.utmSource(), "utmSource", true);
        String medium = TrackingValues.campaignValue(request.utmMedium(), "utmMedium", true);
        String campaign = TrackingValues.campaignValue(request.utmCampaign(), "utmCampaign", false);
        if ("begin_checkout".equals(request.loaiSuKien()) && request.maDoiTuong() != null) {
            throw invalid("maDoiTuong", "Begin checkout không gắn mã đối tượng theo quy chuẩn bàn giao");
        }
        NguoiDung user = userId == null ? null : users.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.SESSION_USER_NOT_FOUND));
        if (user != null && !"ACTIVE".equals(user.getTrangThai())) {
            throw new AppException(ErrorCode.ACCOUNT_DISABLED);
        }

        if (PRODUCT_EVENTS.contains(request.loaiSuKien())) {
            if (request.maDoiTuong() == null) throw invalid("maDoiTuong", "Sự kiện này cần mã hộp quà");
            if (!products.existsById(request.maDoiTuong())) throw new AppException(ErrorCode.PRODUCT_NOT_FOUND);
        }

        // Serialize purchase requests on their order. READ_COMMITTED observes the previous commit
        // after waiting for this lock, without broad gap locks on the non-unique event lookup.
        if ("purchase".equals(request.loaiSuKien())) {
            if (user == null) throw new AppException(ErrorCode.UNAUTHORIZED);
            if (request.maDoiTuong() == null) throw invalid("maDoiTuong", "Purchase cần mã đơn hàng nội bộ");
            DonHang order = events.lockOrder(request.maDoiTuong())
                    .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
            if (!userId.equals(order.getNguoiDung().getMaNguoiDung())) {
                throw new AppException(ErrorCode.FORBIDDEN);
            }
            LocalDateTime now = LocalDateTime.now(clock);
            boolean paid = events.findVerifiedPurchases(List.of(order.getMaDonHang())).stream()
                    .anyMatch(payment -> !payment.paidAt().isAfter(now));
            if (!paid) throw invalid("maDoiTuong", "Đơn chưa có thanh toán hợp lệ để ghi nhận purchase");
            if (events.findFirstByLoaiSuKienAndMaDoiTuongOrderByMaLogAsc("purchase", order.getMaDonHang()).isPresent()) {
                return new EventTrackResponse(true);
            }
        }

        NhatKyHanhVi first = events.findFirstByMaPhienOrderByThoiDiemAscMaLogAsc(request.maPhien()).orElse(null);
        LocalDateTime now = LocalDateTime.now(clock);
        if (first != null) {
            NhatKyHanhVi identified = events
                    .findFirstByMaPhienAndNguoiDungIsNotNullOrderByThoiDiemAscMaLogAsc(request.maPhien())
                    .orElse(null);
            if (identified != null && !identified.getNguoiDung().getMaNguoiDung().equals(userId)) {
                throw invalid("maPhien", "Vui lòng tạo phiên mới khi đăng xuất hoặc đổi tài khoản");
            }
            NhatKyHanhVi last = events.findFirstByMaPhienOrderByThoiDiemDescMaLogDesc(request.maPhien()).orElse(first);
            if (last.getThoiDiem().isBefore(now.minusMinutes(30))) {
                throw invalid("maPhien", "Phiên đã hết hạn sau 30 phút không hoạt động, vui lòng tạo phiên mới");
            }
        }

        NhatKyHanhVi entry = new NhatKyHanhVi();
        entry.setNguoiDung(user);
        entry.setMaPhien(request.maPhien());
        entry.setLoaiSuKien(request.loaiSuKien());
        entry.setDuongDanTrang(path);
        entry.setMaDoiTuong(request.maDoiTuong());
        entry.setUtmSource(first == null ? (source == null ? "direct" : source) : first.getUtmSource());
        entry.setUtmMedium(first == null ? medium : first.getUtmMedium());
        entry.setUtmCampaign(first == null ? campaign : first.getUtmCampaign());
        entry.setLoaiThietBi(first == null ? TrackingValues.device(request.loaiThietBi(), userAgent) : first.getLoaiThietBi());
        entry.setIpBam(ipHash);
        entry.setThoiDiem(now);
        events.saveAndFlush(entry);
        return new EventTrackResponse(true);
    }
}
