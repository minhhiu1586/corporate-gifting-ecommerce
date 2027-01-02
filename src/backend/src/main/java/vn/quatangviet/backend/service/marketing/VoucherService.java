package vn.quatangviet.backend.service.marketing;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.marketing.AdminVoucherCreateRequest;
import vn.quatangviet.backend.model.dto.marketing.AdminVoucherItemResponse;
import vn.quatangviet.backend.model.dto.marketing.AdminVoucherResponse;
import vn.quatangviet.backend.model.dto.marketing.AvailableVoucherResponse;
import vn.quatangviet.backend.model.dto.marketing.VoucherValidateResponse;
import vn.quatangviet.backend.model.dto.order.CartResponse;
import vn.quatangviet.backend.model.entity.ChienDichMua;
import vn.quatangviet.backend.model.entity.MaGiamGia;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.campaign.ChienDichMuaRepository;
import vn.quatangviet.backend.repository.campaign.MaGiamGiaRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;
import vn.quatangviet.backend.service.common.Vnd;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class VoucherService {

    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final String NO_USES_LEFT = "Mã giảm giá đã hết lượt sử dụng";

    private final MaGiamGiaRepository vouchers;
    private final ChienDichMuaRepository campaigns;
    private final NguoiDungRepository users;
    private final SecurityAuditService auditService;

    public VoucherService(
            MaGiamGiaRepository vouchers,
            ChienDichMuaRepository campaigns,
            NguoiDungRepository users,
            SecurityAuditService auditService) {
        this.vouchers = vouchers;
        this.campaigns = campaigns;
        this.users = users;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<AvailableVoucherResponse> listAvailableVouchers() {
        return vouchers.findAvailable(LocalDateTime.now()).stream()
                .map(v -> new AvailableVoucherResponse(
                        v.getMaCode(),
                        v.getMoTa(),
                        v.getLoaiGiam(),
                        v.getGiaTriGiam(),
                        v.getGiamToiDa(),
                        v.getDonToiThieu(),
                        v.getNgayHetHan(),
                        Math.max(0, v.getSoLuotToiDa() - v.getSoLuotDaDung())
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public VoucherValidateResponse validateVoucher(String code, CartResponse cart) {
        if (cart.items().isEmpty()) {
            throw new AppException(ErrorCode.CART_EMPTY);
        }
        BigDecimal merchandise = cart.merchandiseTotal();
        var match = vouchers.findByMaCodeIgnoreCase(code.strip());
        MaGiamGia voucher = requireVoucher(match, merchandise, "maCode");
        BigDecimal discountAmount = calculateDiscountAmount(voucher, merchandise);
        return new VoucherValidateResponse(true, discountAmount, "Áp dụng mã giảm giá thành công");
    }

    @Transactional(readOnly = true)
    public VoucherValidateResponse previewVoucher(String code, CartResponse cart) {
        try {
            return validateVoucher(code, cart);
        } catch (AppException ex) {
            if (ex.getErrorCode() != ErrorCode.INVALID_VOUCHER) {
                throw ex;
            }
            return new VoucherValidateResponse(false, BigDecimal.ZERO, ex.getMessage());
        }
    }

    @Transactional
    public MaGiamGia claimForOrder(String code, BigDecimal merchandise) {
        var match = vouchers.findLockedByMaCodeIgnoreCase(code.strip());
        MaGiamGia voucher = requireVoucher(match, merchandise, "maVoucher");
        if (vouchers.incrementUsageIfAvailable(voucher.getMaVoucher()) == 0) {
            throw AppException.forField(ErrorCode.INVALID_VOUCHER, "maVoucher", NO_USES_LEFT);
        }
        return voucher;
    }

    @Transactional
    public void returnUsage(Long voucherId) {
        vouchers.decrementUsageIfPositive(voucherId);
    }

    private MaGiamGia requireVoucher(Optional<MaGiamGia> match, BigDecimal merchandise, String field) {
        MaGiamGia voucher = match.orElseThrow(() ->
                AppException.forField(ErrorCode.INVALID_VOUCHER, field, "Mã giảm giá không tồn tại"));
        LocalDateTime now = LocalDateTime.now();
        if (!Boolean.TRUE.equals(voucher.getTrangThai())) {
            throw AppException.forField(ErrorCode.INVALID_VOUCHER, field, "Mã giảm giá đã ngừng áp dụng");
        }
        if (now.isBefore(voucher.getNgayBatDau())) {
            throw AppException.forField(ErrorCode.INVALID_VOUCHER, field, "Mã giảm giá chưa đến ngày sử dụng");
        }
        if (!now.isBefore(voucher.getNgayHetHan())) {
            throw AppException.forField(ErrorCode.INVALID_VOUCHER, field, "Mã giảm giá đã hết hạn");
        }
        if (voucher.getSoLuotDaDung() >= voucher.getSoLuotToiDa()) {
            throw AppException.forField(ErrorCode.INVALID_VOUCHER, field, NO_USES_LEFT);
        }
        if (merchandise.compareTo(voucher.getDonToiThieu()) < 0) {
            String minimum = NumberFormat.getNumberInstance(Locale.forLanguageTag("vi-VN"))
                    .format(voucher.getDonToiThieu());
            throw AppException.forField(ErrorCode.INVALID_VOUCHER, field, "Mã áp dụng cho đơn từ " + minimum + "đ");
        }
        return voucher;
    }

    public static BigDecimal calculateDiscountAmount(MaGiamGia voucher, BigDecimal merchandise) {
        BigDecimal discount = voucher.getGiaTriGiam();
        if ("PERCENT".equalsIgnoreCase(voucher.getLoaiGiam())) {
            discount = merchandise.multiply(discount).movePointLeft(2);
            if (voucher.getGiamToiDa() != null) {
                discount = discount.min(voucher.getGiamToiDa());
            }
        }
        return Vnd.round(discount).min(merchandise);
    }

    @Transactional(readOnly = true)
    public List<AdminVoucherItemResponse> listAdminVouchers() {
        return vouchers.findAll(Sort.by(Sort.Order.desc("maVoucher"))).stream()
                .map(this::toAdminItem)
                .toList();
    }

    @Transactional
    public AdminVoucherItemResponse updateVoucherStatus(
            Long voucherId,
            boolean active,
            Long adminId,
            String clientIp) {
        MaGiamGia entity = vouchers.findById(voucherId)
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_VOUCHER, "Không tìm thấy mã giảm giá"));
        entity.setTrangThai(active);
        MaGiamGia saved = vouchers.save(entity);

        NguoiDung admin = adminId != null ? users.findById(adminId).orElse(null) : null;
        auditService.recordEvent(
                admin,
                "ADMIN_ACTION",
                "LOW",
                "/api/v1/admin/vouchers/" + saved.getMaVoucher() + "/status",
                clientIp,
                (active ? "Mở lại" : "Tắt") + " mã giảm giá " + saved.getMaCode()
        );
        return toAdminItem(saved);
    }

    private AdminVoucherItemResponse toAdminItem(MaGiamGia v) {
        return new AdminVoucherItemResponse(
                v.getMaVoucher(),
                v.getMaCode(),
                v.getMoTa(),
                v.getLoaiGiam(),
                v.getGiaTriGiam(),
                v.getGiamToiDa(),
                v.getDonToiThieu(),
                v.getSoLuotDaDung(),
                v.getSoLuotToiDa(),
                v.getNgayBatDau(),
                v.getNgayHetHan(),
                Boolean.TRUE.equals(v.getTrangThai()),
                v.getChienDichMua() != null ? v.getChienDichMua().getTenChienDich() : null
        );
    }

    @Transactional
    public AdminVoucherResponse createVoucher(
            AdminVoucherCreateRequest request,
            Long adminId,
            String clientIp) {
        String code = request.maCode().trim().toUpperCase(Locale.ROOT);
        if (vouchers.existsByMaCodeIgnoreCase(code)) {
            throw AppException.forField(ErrorCode.DUPLICATE_VOUCHER_CODE, "maCode");
        }
        if ("PERCENT".equals(request.loaiGiam()) && request.giaTriGiam().compareTo(HUNDRED) > 0) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, "giaTriGiam", "Mức giảm không được vượt quá 100%");
        }

        LocalDateTime start = request.ngayBatDau() != null ? request.ngayBatDau() : LocalDateTime.now();
        if (!request.ngayHetHan().isAfter(start)) {
            throw AppException.forField(ErrorCode.INVALID_DATE_RANGE, "ngayHetHan",
                    "Hạn sử dụng phải sau thời điểm bắt đầu");
        }

        ChienDichMua campaign = null;
        if (request.maChienDich() != null) {
            campaign = campaigns.findById(request.maChienDich())
                    .orElseThrow(() -> new AppException(ErrorCode.CAMPAIGN_NOT_FOUND));
        }

        MaGiamGia entity = new MaGiamGia();
        entity.setChienDichMua(campaign);
        entity.setMaCode(code);
        entity.setMoTa(request.moTa() != null ? request.moTa().trim() : null);
        entity.setLoaiGiam(request.loaiGiam().trim().toUpperCase(Locale.ROOT));
        entity.setGiaTriGiam(request.giaTriGiam());
        entity.setGiamToiDa(request.giamToiDa());
        entity.setDonToiThieu(request.donToiThieu());
        entity.setSoLuotToiDa(request.soLuotToiDa());
        entity.setSoLuotDaDung(0);
        entity.setNgayBatDau(start);
        entity.setNgayHetHan(request.ngayHetHan());
        entity.setTrangThai(true);

        MaGiamGia saved = vouchers.save(entity);

        NguoiDung admin = adminId != null ? users.findById(adminId).orElse(null) : null;
        auditService.recordEvent(
                admin,
                "ADMIN_ACTION",
                "LOW",
                "/api/v1/admin/vouchers",
                clientIp,
                "Tạo mã giảm giá " + saved.getMaCode() + " (ID=" + saved.getMaVoucher() + ")"
        );
        return new AdminVoucherResponse(saved.getMaVoucher(), saved.getMaCode());
    }
}
