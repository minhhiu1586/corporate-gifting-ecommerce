package vn.quatangviet.backend.service.marketing;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.marketing.AdminVoucherCreateRequest;
import vn.quatangviet.backend.model.dto.marketing.AdminVoucherResponse;
import vn.quatangviet.backend.model.dto.marketing.VoucherValidateRequest;
import vn.quatangviet.backend.model.dto.marketing.VoucherValidateResponse;
import vn.quatangviet.backend.model.entity.MaGiamGia;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.campaign.ChienDichMuaRepository;
import vn.quatangviet.backend.repository.campaign.MaGiamGiaRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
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

        VoucherValidateResponse res = voucherService.validateVoucher(
                new VoucherValidateRequest("TET2027", new BigDecimal("5000000")));

        assertTrue(res.hopLe());
        assertEquals(0, new BigDecimal("300000").compareTo(res.soTienGiam()));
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
                () -> voucherService.validateVoucher(new VoucherValidateRequest("OLD", new BigDecimal("500000"))));
        assertEquals(ErrorCode.INVALID_VOUCHER, ex.getErrorCode());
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
