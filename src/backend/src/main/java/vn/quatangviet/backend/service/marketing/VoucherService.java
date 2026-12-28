package vn.quatangviet.backend.service.marketing;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.marketing.AdminVoucherCreateRequest;
import vn.quatangviet.backend.model.dto.marketing.AdminVoucherResponse;
import vn.quatangviet.backend.model.dto.marketing.VoucherValidateRequest;
import vn.quatangviet.backend.model.dto.marketing.VoucherValidateResponse;
import vn.quatangviet.backend.model.entity.ChienDichMua;
import vn.quatangviet.backend.model.entity.MaGiamGia;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.campaign.ChienDichMuaRepository;
import vn.quatangviet.backend.repository.campaign.MaGiamGiaRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.Locale;

@Service
public class VoucherService {

    private static final BigDecimal HUNDRED = new BigDecimal("100");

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
    public VoucherValidateResponse validateVoucher(VoucherValidateRequest request) {
        MaGiamGia voucher = vouchers.findByMaCodeIgnoreCase(request.maCode().trim())
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_VOUCHER));

        if (!isVoucherApplicable(voucher, request.tamTinh(), LocalDateTime.now())) {
            throw new AppException(ErrorCode.INVALID_VOUCHER);
        }

        BigDecimal discountAmount = calculateDiscountAmount(voucher, request.tamTinh());
        return new VoucherValidateResponse(true, discountAmount, "Áp dụng mã giảm giá thành công");
    }

    public static boolean isVoucherApplicable(MaGiamGia voucher, BigDecimal subtotal, LocalDateTime now) {
        return Boolean.TRUE.equals(voucher.getTrangThai())
                && !now.isBefore(voucher.getNgayBatDau())
                && !now.isAfter(voucher.getNgayHetHan())
                && voucher.getSoLuotDaDung() < voucher.getSoLuotToiDa()
                && subtotal.compareTo(voucher.getDonToiThieu()) >= 0;
    }

    public static BigDecimal calculateDiscountAmount(MaGiamGia voucher, BigDecimal subtotal) {
        if ("PERCENT".equalsIgnoreCase(voucher.getLoaiGiam())) {
            BigDecimal computed = subtotal.multiply(voucher.getGiaTriGiam())
                    .divide(HUNDRED, 2, RoundingMode.HALF_UP);
            return voucher.getGiamToiDa() != null ? computed.min(voucher.getGiamToiDa()) : computed;
        }
        return voucher.getGiaTriGiam().min(subtotal);
    }

    @Transactional
    public AdminVoucherResponse createVoucher(
            AdminVoucherCreateRequest request,
            Long adminId,
            String clientIp) {
        String code = request.maCode().trim().toUpperCase(Locale.ROOT);
        if (vouchers.existsByMaCodeIgnoreCase(code)) {
            throw new AppException(ErrorCode.DUPLICATE_VOUCHER_CODE);
        }

        LocalDateTime start = request.ngayBatDau() != null ? request.ngayBatDau() : LocalDateTime.now();
        if (request.ngayHetHan().isBefore(start)) {
            throw new AppException(ErrorCode.INVALID_DATE_RANGE);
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
