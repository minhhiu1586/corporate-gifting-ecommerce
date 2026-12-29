package vn.quatangviet.backend.service.design;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.repository.auth.NhatKyAnToanRepository;
import vn.quatangviet.backend.repository.design.LuotQuetQrRepository;
import vn.quatangviet.backend.security.IpHasher;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;
import vn.quatangviet.backend.service.payment.PaymentGateway;

import java.time.LocalDateTime;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest(properties = {
        "spring.jpa.defer-datasource-initialization=true",
        "spring.sql.init.data-locations=classpath:qr-scans.sql"
})
@ActiveProfiles("test")
@MockitoBean(types = {PaymentGateway.class, BrevoEmailService.class, MediaUploadService.class})
class QrScanIntegrationTest {

    @Autowired private GreetingService greetings;
    @Autowired private LuotQuetQrRepository scans;
    @Autowired private NhatKyAnToanRepository alerts;
    @Autowired private JdbcTemplate jdbc;

    @Test
    void flagsOnlyRepeatedScansOfTheSameCodeAndIp() {
        String ip = "192.0.2.1";
        repeat("THIEP01", ip, 10);
        assertThat(scan("thiep01", ip)).isTrue();
        assertThat(scans.countByMaQrLoiChuc_MaQrAndNghiNgoSpamFalse(1L)).isEqualTo(10);
        assertThat(scan("THIEP02", ip)).isFalse();
        assertThat(scan("THIEP01", "192.0.2.2")).isFalse();
        assertThat(alerts.findAll()).filteredOn(log -> IpHasher.hash(ip).equals(log.getIpBam()))
                .singleElement().satisfies(log -> {
                    assertThat(log.getLoaiCanhBao()).isEqualTo("SUSPICIOUS_QR_SCAN");
                    assertThat(log.getChiTiet()).contains("11 lượt");
                });
    }

    @Test
    void rateLimitExpiresBeforeTheSpamFlag() {
        String ip = "192.0.2.3";
        repeat("THIEP02", ip, 30);
        var error = assertThrows(AppException.class, () -> scan("THIEP02", ip));
        assertThat(error.getErrorCode()).isEqualTo(ErrorCode.RATE_LIMIT_EXCEEDED);
        assertThat(scans.countRecent(2L, IpHasher.hash(ip), LocalDateTime.now().minusMinutes(1))).isEqualTo(30);
        assertThat(greetings.getGreeting("THIEP02").daKichHoat()).isTrue();

        moveScansBack(ip, 2);
        assertThat(scan("THIEP02", ip)).isTrue();
        moveScansBack(ip, 6);
        assertThat(scan("THIEP02", ip)).isFalse();
    }

    @Test
    void concurrentScansCannotBothTakeTheTenthPlace() throws Exception {
        String ip = "192.0.2.4";
        repeat("THIEP03", ip, 9);
        var start = new CyclicBarrier(2);
        Callable<Boolean> task = () -> {
            start.await(5, TimeUnit.SECONDS);
            return scan("THIEP03", ip);
        };
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(task);
            var second = pool.submit(task);
            assertThat(first.get(10, TimeUnit.SECONDS)).isNotEqualTo(second.get(10, TimeUnit.SECONDS));
        }
        assertThat(scans.countByMaQrLoiChuc_MaQrAndNghiNgoSpamFalse(3L)).isEqualTo(10);
    }

    private boolean scan(String code, String ip) {
        return greetings.recordScan(code, null, ip, null).nghiNgoSpam();
    }

    private void repeat(String code, String ip, int count) {
        for (int i = 0; i < count; i++) {
            scan(code, ip);
        }
    }

    private void moveScansBack(String ip, int minutes) {
        jdbc.update("update luot_quet_qr set thoi_diem_quet = ? where ip_bam = ?",
                LocalDateTime.now().minusMinutes(minutes), IpHasher.hash(ip));
    }
}
