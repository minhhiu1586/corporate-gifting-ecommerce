package vn.quatangviet.backend.service.design;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.mapper.DesignMapper;
import vn.quatangviet.backend.model.dto.design.GreetingDetailResponse;
import vn.quatangviet.backend.model.dto.design.QrScanRequest;
import vn.quatangviet.backend.model.dto.design.QrScanResponse;
import vn.quatangviet.backend.model.entity.LuotQuetQr;
import vn.quatangviet.backend.model.entity.MaQrLoiChuc;
import vn.quatangviet.backend.repository.design.LuotQuetQrRepository;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;
import vn.quatangviet.backend.security.IpHasher;
import vn.quatangviet.backend.service.auth.SecurityAuditService;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class GreetingService {

    private static final int NORMAL_SCANS_PER_FIVE_MINUTES = 10;
    private static final int MAX_SCANS_PER_MINUTE = 30;

    private final MaQrLoiChucRepository qrCodes;
    private final LuotQuetQrRepository scans;
    private final SecurityAuditService auditService;
    private final DesignMapper mapper;

    public GreetingService(
            MaQrLoiChucRepository qrCodes,
            LuotQuetQrRepository scans,
            SecurityAuditService auditService,
            DesignMapper mapper) {
        this.qrCodes = qrCodes;
        this.scans = scans;
        this.auditService = auditService;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public GreetingDetailResponse getGreeting(String code) {
        var qr = qrCodes.findByMaDuyNhatIgnoreCase(code.trim());
        return mapper.toGreetingDetail(requireAvailable(qr, LocalDateTime.now()));
    }

    private MaQrLoiChuc requireAvailable(Optional<MaQrLoiChuc> result, LocalDateTime now) {
        return result.filter(qr -> qr.choPhepXem(now))
                .orElseThrow(() -> new AppException(ErrorCode.GREETING_NOT_FOUND));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public QrScanResponse recordScan(
            String code,
            QrScanRequest request,
            String clientIp,
            String headerUserAgent) {
        var result = qrCodes.findLockedByMaDuyNhatIgnoreCase(code.trim());
        var now = LocalDateTime.now();
        var qr = requireAvailable(result, now);
        String ipHash = IpHasher.hash(clientIp);
        long recent = scans.countRecent(qr.getMaQr(), ipHash, now.minusMinutes(5));
        if (recent >= MAX_SCANS_PER_MINUTE
                && scans.countRecent(qr.getMaQr(), ipHash, now.minusMinutes(1)) >= MAX_SCANS_PER_MINUTE) {
            throw new AppException(ErrorCode.RATE_LIMIT_EXCEEDED);
        }

        boolean suspectedSpam = recent >= NORMAL_SCANS_PER_FIVE_MINUTES;
        LuotQuetQr entry = new LuotQuetQr();
        entry.setThoiDiemQuet(now);
        entry.setMaQrLoiChuc(qr);
        entry.setIpBam(ipHash);
        entry.setLoaiThietBi(resolveDeviceType(request));
        entry.setUserAgent(resolveUserAgent(request, headerUserAgent));
        entry.setQuocGiaTinh(request != null ? trimMax(request.quocGiaTinh(), 80) : null);
        entry.setNghiNgoSpam(suspectedSpam);
        scans.save(entry);

        if (suspectedSpam) {
            auditService.recordEvent(null, "SUSPICIOUS_QR_SCAN", "MEDIUM",
                    "/api/v1/greetings/{code}/scan", clientIp,
                    "Mã QR số " + qr.getMaQr() + " có " + (recent + 1) + " lượt quét cùng IP trong 5 phút");
        }
        return new QrScanResponse(true, suspectedSpam);
    }

    private String resolveDeviceType(QrScanRequest request) {
        if (request == null || request.loaiThietBi() == null || request.loaiThietBi().isBlank()) {
            return "UNKNOWN";
        }
        return trimMax(request.loaiThietBi(), 20);
    }

    private String resolveUserAgent(QrScanRequest request, String headerUserAgent) {
        if (request != null && request.userAgent() != null && !request.userAgent().isBlank()) {
            return trimMax(request.userAgent(), 255);
        }
        return trimMax(headerUserAgent, 255);
    }

    private String trimMax(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        return trimmed.length() > maxLength ? trimmed.substring(0, maxLength) : trimmed;
    }
}
