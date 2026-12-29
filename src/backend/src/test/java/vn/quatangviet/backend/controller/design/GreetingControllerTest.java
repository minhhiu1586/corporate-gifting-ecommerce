package vn.quatangviet.backend.controller.design;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import vn.quatangviet.backend.controller.AbstractWebContractTest;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.security.IpHasher;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class GreetingControllerTest extends AbstractWebContractTest {

    private static final String PATH = "/api/v1/greetings/THIEP01";

    @ParameterizedTest
    @EnumSource(value = TrangThaiDon.class, names = {"PAID", "PREPARING", "SHIPPING", "DELIVERED"})
    void activeCardCanBeOpenedAndScannedWithoutLogin(TrangThaiDon orderStatus) throws Exception {
        var qr = card(orderStatus, true);
        qr.setNgayKichHoat(LocalDateTime.now().minusYears(3));

        mvc.perform(get(PATH))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.loiChuc").value("Chúc mừng sinh nhật!"));
        verifyNoInteractions(qrScans);

        mvc.perform(post(PATH + "/scan"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.recorded").value(true));
        verify(qrScans).save(any());
    }

    @ParameterizedTest
    @CsvSource({",true", "PENDING,true", "CANCELLED,true", "CANCELLED,false", "PAID,false"})
    void requiresBothActivationAndPaidOrder(TrangThaiDon orderStatus, boolean active) throws Exception {
        card(orderStatus, active);
        assertUnavailable();
    }

    @Test
    void eleventhScanReturnsCreatedAndWarnsWithoutHidingTheCard() throws Exception {
        card(TrangThaiDon.PAID, true);
        when(qrScans.countRecent(eq(1L), eq(IpHasher.hash("127.0.0.1")), any())).thenReturn(10L);
        mvc.perform(post(PATH + "/scan").header("X-Forwarded-For", "192.0.2.1"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.recorded").value(true))
                .andExpect(jsonPath("$.data.nghiNgoSpam").value(true));
        verify(auditLogs).save(any());
    }

    @Test
    void limitingScansDoesNotPreventOpeningTheGreeting() throws Exception {
        card(TrangThaiDon.PAID, true);
        when(qrScans.countRecent(eq(1L), any(), any())).thenReturn(30L);
        mvc.perform(post(PATH + "/scan"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error.code").value("RATE_LIMIT_EXCEEDED"));
        mvc.perform(get(PATH))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.loiChuc").value("Chúc mừng sinh nhật!"));
    }

    @Test
    void unknownCodeReturnsSameResponse() throws Exception {
        assertUnavailable();
    }

    @Test
    void expiredCardCannotBeOpenedOrScanned() throws Exception {
        card(TrangThaiDon.PAID, true).setNgayHetHan(LocalDateTime.now().minusMinutes(1));
        assertUnavailable();
    }

    private void assertUnavailable() throws Exception {
        for (var request : List.of(get(PATH), post(PATH + "/scan"))) {
            mvc.perform(request)
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.error.code").value("NOT_FOUND"))
                    .andExpect(jsonPath("$.error.message").value("Thiệp này hiện chưa khả dụng"))
                    .andExpect(jsonPath("$.data").doesNotExist());
        }
        verifyNoInteractions(qrScans);
    }

    private MaQrLoiChuc card(TrangThaiDon status, boolean active) {
        var qr = new MaQrLoiChuc();
        qr.setMaQr(1L);
        qr.setMaDuyNhat("THIEP01");
        qr.setLoiChuc("Chúc mừng sinh nhật!");
        qr.setDaKichHoat(active);
        if (status != null) {
            var order = new DonHang();
            order.setTrangThai(status);
            qr.setDonHang(order);
        }
        when(qrCodes.findByMaDuyNhatIgnoreCase("THIEP01")).thenReturn(Optional.of(qr));
        when(qrCodes.findLockedByMaDuyNhatIgnoreCase("THIEP01")).thenReturn(Optional.of(qr));
        return qr;
    }
}
