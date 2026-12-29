package vn.quatangviet.backend.service.marketing;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.marketing.AdminVoucherCreateRequest;
import vn.quatangviet.backend.model.dto.marketing.AdminVoucherResponse;
import vn.quatangviet.backend.model.dto.marketing.VoucherValidateResponse;
import vn.quatangviet.backend.model.dto.order.CartItemDto;
import vn.quatangviet.backend.model.dto.order.CartResponse;
import vn.quatangviet.backend.model.entity.MaGiamGia;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.campaign.ChienDichMuaRepository;
import vn.quatangviet.backend.repository.campaign.MaGiamGiaRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class VoucherServiceTest {

    @Mock private MaGiamGiaRepository vouchers;
    @Mock private ChienDichMuaRepository campaigns;
    @Mock private NguoiDungRepository users;
    @Mock private SecurityAuditService auditService;

    private VoucherService voucherService;

    @BeforeEach
    void setUp() {
        voucherService = new VoucherService(vouchers, campaigns, users, auditService);
    }

    @ParameterizedTest
    @CsvSource({
            "PERCENT, 10,       200001,      20000",
            "PERCENT, 10,       200005,      20001",
            "PERCENT, 0.01,     1004999,     100",
            "FIXED,   10000.50, 200001,      10001",
            "FIXED,   2000000,  1900000,     1900000",
            "PERCENT, 100,      1900000,     1900000"
    })
    void discountRoundsOnceToWholeDong(String type, BigDecimal value, BigDecimal subtotal, BigDecimal expected) {
        var voucher = new MaGiamGia();
        voucher.setLoaiGiam(type);
        voucher.setGiaTriGiam(value);

        assertEquals(expected, VoucherService.calculateDiscountAmount(voucher, subtotal));
    }

    @Test
    void validateVoucher_percentWithCap_returnsCappedDiscount() {
        MaGiamGia voucher = new MaGiamGia();
        voucher.setMaCode("TET2027");
        voucher.setLoaiGiam("PERCENT");
        voucher.setGiaTriGiam(new BigDecimal("10"));
        voucher.setGiamToiDa(new BigDecimal("300000"));
        voucher.setDonToiThieu(new BigDecimal("1000000"));
        voucher.setSoLuotToiDa(100);
        voucher.setSoLuotDaDung(5);
        voucher.setNgayBatDau(LocalDateTime.now().minusDays(1));
        voucher.setNgayHetHan(LocalDateTime.now().plusDays(10));
        voucher.setTrangThai(true);

        when(vouchers.findByMaCodeIgnoreCase("TET2027")).thenReturn(Optional.of(voucher));

        VoucherValidateResponse res = voucherService.validateVoucher("TET2027", cart("5000000"));

        assertTrue(res.hopLe());
        assertEquals(0, new BigDecimal("300000").compareTo(res.soTienGiam()));
        verify(vouchers, never()).incrementUsageIfAvailable(any());
    }

    @Test
    void validateVoucher_expired_throwsInvalidVoucher() {
        MaGiamGia voucher = new MaGiamGia();
        voucher.setMaCode("OLD");
        voucher.setLoaiGiam("FIXED");
        voucher.setGiaTriGiam(new BigDecimal("50000"));
        voucher.setDonToiThieu(BigDecimal.ZERO);
        voucher.setSoLuotToiDa(10);
        voucher.setSoLuotDaDung(0);
        voucher.setNgayBatDau(LocalDateTime.now().minusDays(10));
        voucher.setNgayHetHan(LocalDateTime.now().minusDays(1));
        voucher.setTrangThai(true);

        when(vouchers.findByMaCodeIgnoreCase("OLD")).thenReturn(Optional.of(voucher));

        AppException ex = assertThrows(AppException.class,
                () -> voucherService.validateVoucher("OLD", cart("500000")));
        assertEquals(ErrorCode.INVALID_VOUCHER, ex.getErrorCode());
        assertEquals("Mã giảm giá đã hết hạn", ex.getFields().get("maCode"));
    }

    @ParameterizedTest
    @CsvSource({
            "missing, Mã giảm giá không tồn tại",
            "disabled, Mã giảm giá đã ngừng áp dụng",
            "upcoming, Mã giảm giá chưa đến ngày sử dụng",
            "expired, Mã giảm giá đã hết hạn",
            "used, Mã giảm giá đã hết lượt sử dụng",
            "minimum, Mã áp dụng cho đơn từ 500.000đ"
    })
    void validationAndCheckout_reportSameReasonOnTheirOwnField(String condition, String message) {
        var voucher = new MaGiamGia();
        var now = LocalDateTime.now();
        voucher.setNgayBatDau(now.minusDays(2));
        voucher.setNgayHetHan(now.plusDays(2));
        voucher.setSoLuotToiDa(1);
        switch (condition) {
            case "disabled" -> voucher.setTrangThai(false);
            case "upcoming" -> voucher.setNgayBatDau(now.plusDays(1));
            case "expired" -> voucher.setNgayHetHan(now.minusDays(1));
            case "used" -> voucher.setSoLuotDaDung(1);
            case "minimum" -> voucher.setDonToiThieu(new BigDecimal("500000.00"));
        }
        Optional<MaGiamGia> match = "missing".equals(condition) ? Optional.empty() : Optional.of(voucher);
        when(vouchers.findByMaCodeIgnoreCase("TET")).thenReturn(match);
        when(vouchers.findLockedByMaCodeIgnoreCase("TET")).thenReturn(match);
        var cart = cart("499999");

        var preview = assertThrows(AppException.class, () -> voucherService.validateVoucher(" TET ", cart));
        var checkout = assertThrows(AppException.class,
                () -> voucherService.claimForOrder(" TET ", cart.merchandiseTotal()));

        assertEquals(ErrorCode.INVALID_VOUCHER, preview.getErrorCode());
        assertEquals(preview.getErrorCode(), checkout.getErrorCode());
        assertEquals(message, preview.getFields().get("maCode"));
        assertEquals(message, checkout.getFields().get("maVoucher"));
        verify(vouchers, never()).incrementUsageIfAvailable(any());
    }

    private CartResponse cart(String amount) {
        BigDecimal price = new BigDecimal(amount);
        var item = new CartItemDto(1L, 1L, "Hộp quà", "hop-qua", null, null, null, 1, 10,
                price, BigDecimal.ZERO, BigDecimal.ZERO, price);
        return new CartResponse(List.of(item), 1, price, BigDecimal.ZERO, BigDecimal.ZERO, false, price);
    }

    @Test
    void eligibleAtExactMinimum_claimsOneUse() {
        var voucher = new MaGiamGia();
        voucher.setMaVoucher(5L);
        voucher.setNgayBatDau(LocalDateTime.now().minusDays(1));
        voucher.setNgayHetHan(LocalDateTime.now().plusDays(1));
        voucher.setSoLuotToiDa(1);
        voucher.setDonToiThieu(new BigDecimal("500000"));
        when(vouchers.findLockedByMaCodeIgnoreCase("TET")).thenReturn(Optional.of(voucher));
        when(vouchers.incrementUsageIfAvailable(5L)).thenReturn(1);

        assertEquals(voucher, voucherService.claimForOrder("TET", new BigDecimal("500000.00")));
        verify(vouchers).incrementUsageIfAvailable(5L);
    }

    @ParameterizedTest
    @CsvSource({"101, 1, giaTriGiam", "10, 0, ngayHetHan"})
    void rejectsInvalidVoucherBeforeSaving(BigDecimal percent, int days, String field) {
        var start = LocalDateTime.now();
        var request = new AdminVoucherCreateRequest("TET", null, null, "PERCENT", percent, null,
                BigDecimal.ZERO, 10, start, start.plusDays(days));
        var error = assertThrows(AppException.class, () -> voucherService.createVoucher(request, 1L, null));
        assertEquals(error.getMessage(), error.getFields().get(field));
        verify(vouchers, never()).save(any());
    }

    @Test
    void createVoucher_valid_savesAndLogsAdminAction() {
        when(vouchers.existsByMaCodeIgnoreCase("XUAN2027")).thenReturn(false);
        when(vouchers.save(any(MaGiamGia.class))).thenAnswer(inv -> {
            MaGiamGia v = inv.getArgument(0);
            v.setMaVoucher(12L);
            return v;
        });
        when(users.findById(1L)).thenReturn(Optional.empty());

        AdminVoucherCreateRequest req = new AdminVoucherCreateRequest(
                "xuan2027", null, "Giảm Tết", "FIXED",
                new BigDecimal("100000"), null, new BigDecimal("1000000"),
                50, LocalDateTime.now(), LocalDateTime.now().plusDays(30));

        AdminVoucherResponse res = voucherService.createVoucher(req, 1L, "127.0.0.1");

        assertEquals(12L, res.maVoucher());
        assertEquals("XUAN2027", res.maCode());
        verify(auditService).recordEvent(
                eq(null), eq("ADMIN_ACTION"), eq("LOW"),
                eq("/api/v1/admin/vouchers"), eq("127.0.0.1"), contains("XUAN2027"));
    }
}
