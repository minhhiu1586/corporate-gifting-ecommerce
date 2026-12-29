package vn.quatangviet.backend.service.design;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.DesignMapper;
import vn.quatangviet.backend.model.dto.design.GreetingDetailResponse;
import vn.quatangviet.backend.model.dto.design.QrScanRequest;
import vn.quatangviet.backend.model.dto.design.QrScanResponse;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.LuotQuetQr;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.design.LuotQuetQrRepository;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;
import vn.quatangviet.backend.service.auth.SecurityAuditService;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GreetingServiceTest {

    @Mock
    private MaQrLoiChucRepository qrCodes;

    @Mock
    private LuotQuetQrRepository scans;

    @Mock
    private SecurityAuditService auditService;

    private GreetingService greetingService;

    @BeforeEach
    void setUp() {
        greetingService = new GreetingService(
                qrCodes,
                scans,
                auditService,
                new DesignMapper(new ObjectMapper())
        );
    }

    @Test
    void getGreeting_found_returnsGreetingAndCardPreview() {
        MaQrLoiChuc qr = createQr(5L, "QTV-ABCD1234");
        when(qrCodes.findByMaDuyNhatIgnoreCase("QTV-ABCD1234")).thenReturn(Optional.of(qr));

        GreetingDetailResponse detail = greetingService.getGreeting("QTV-ABCD1234");

        assertEquals("QTV-ABCD1234", detail.maDuyNhat());
        assertEquals("Chúc năm mới an khang!", detail.loiChuc());
        assertEquals("https://cdn.example.com/card.png", detail.anhThiepUrl());
    }

    @ParameterizedTest
    @ValueSource(longs = {0, 5, 9})
    void firstTenScansAreValid(long previous) {
        prepareScans(previous);

        QrScanResponse response = greetingService.recordScan(
                "QTV-ABCD1234",
                new QrScanRequest("MOBILE", "Safari", "TP.HCM"),
                "127.0.0.1",
                "Safari"
        );

        assertTrue(response.recorded());
        assertFalse(response.nghiNgoSpam());
        verify(scans).save(argThat(scan -> !scan.getNghiNgoSpam()));
        verifyNoInteractions(auditService);
    }

    @ParameterizedTest
    @ValueSource(longs = {10, 29})
    void repeatedScansAreRecordedAndFlagged(long previous) {
        prepareScans(previous);

        QrScanResponse response = greetingService.recordScan(
                "QTV-ABCD1234", null, "127.0.0.1", "Bot/1.0");

        assertTrue(response.recorded());
        assertTrue(response.nghiNgoSpam());
        verify(scans).save(argThat(LuotQuetQr::getNghiNgoSpam));
        verify(auditService).recordEvent(eq(null), eq("SUSPICIOUS_QR_SCAN"), eq("MEDIUM"),
                eq("/api/v1/greetings/{code}/scan"), eq("127.0.0.1"), contains((previous + 1) + " lượt"));
    }

    @Test
    void thirtyEarlierScansInFiveMinutesDoNotBlockTheNextMinute() {
        prepareScans(30L, 0L);
        var result = greetingService.recordScan("QTV-ABCD1234", null, "127.0.0.1", null);
        assertTrue(result.recorded());
        assertTrue(result.nghiNgoSpam());
    }

    @Test
    void thirtyFirstScanInOneMinuteIsNotStored() {
        prepareScans(30L, 30L);

        AppException ex = assertThrows(AppException.class,
                () -> greetingService.recordScan("QTV-ABCD1234", null, "10.0.0.5", "Bot/1.0"));

        assertEquals(ErrorCode.RATE_LIMIT_EXCEEDED, ex.getErrorCode());
        verify(scans, never()).save(any());
        verifyNoInteractions(auditService);
    }

    private void prepareScans(long previous, Long... lastMinute) {
        var qr = createQr(5L, "QTV-ABCD1234");
        when(qrCodes.findLockedByMaDuyNhatIgnoreCase("QTV-ABCD1234")).thenReturn(Optional.of(qr));
        when(scans.countRecent(eq(5L), anyString(), any(LocalDateTime.class)))
                .thenReturn(previous, lastMinute);
    }

    private MaQrLoiChuc createQr(Long id, String code) {
        ThietKeCaNhan design = new ThietKeCaNhan();
        design.setAnhXemTruocUrl("https://cdn.example.com/card.png");

        DonHang order = new DonHang();
        order.setTrangThai(TrangThaiDon.PAID);
        MaQrLoiChuc qr = new MaQrLoiChuc();
        qr.setDonHang(order);
        qr.setMaQr(id);
        qr.setThietKeCaNhan(design);
        qr.setMaDuyNhat(code);
        qr.setTenNguoiGui("Công ty ABC");
        qr.setTenNguoiNhan("Chị Hoa");
        qr.setLoiChuc("Chúc năm mới an khang!");
        qr.setDaKichHoat(true);
        return qr;
    }
}
