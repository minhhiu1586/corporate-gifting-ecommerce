package vn.quatangviet.backend.service.design;

import org.springframework.stereotype.Service;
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
import vn.quatangviet.backend.service.auth.SecurityAuditService;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.HexFormat;

@Service
public class GreetingService {

    private static final int SPAM_THRESHOLD_PER_MINUTE = 5;
    private static final int BLOCK_THRESHOLD_PER_MINUTE = 10;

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
        return mapper.toGreetingDetail(findAvailableQr(code));
    }

    private MaQrLoiChuc findAvailableQr(String code) {
        return qrCodes.findByMaDuyNhatIgnoreCase(code.trim())
                .filter(qr -> qr.choPhepXem(LocalDateTime.now()))
                .orElseThrow(() -> new AppException(ErrorCode.GREETING_NOT_FOUND));
    }

    @Transactional(noRollbackFor = AppException.class)
    public QrScanResponse recordScan(
            String code,
            QrScanRequest request,
            String clientIp,
            String headerUserAgent) {
        MaQrLoiChuc qr = findAvailableQr(code);

        String ipHash = hashIp(clientIp);
        LocalDateTime oneMinuteAgo = LocalDateTime.now().minusMinutes(1);
        long recentScans = scans.countByMaQrLoiChuc_MaQrAndIpBamAndThoiDiemQuetAfter(
                qr.getMaQr(), ipHash, oneMinuteAgo);

        if (recentScans >= BLOCK_THRESHOLD_PER_MINUTE) {
            auditService.recordEvent(
                    null,
                    "QR_SCAN_SPAM",
                    "MEDIUM",
                    "/api/v1/greetings/" + qr.getMaDuyNhat() + "/scan",
                    clientIp,
                    "Vượt ngưỡng quét QR (" + recentScans + " lượt/phút)"
            );
            throw new AppException(ErrorCode.RATE_LIMIT_EXCEEDED);
        }

        boolean suspectedSpam = recentScans >= SPAM_THRESHOLD_PER_MINUTE;

        LuotQuetQr entry = new LuotQuetQr();
        entry.setMaQrLoiChuc(qr);
        entry.setIpBam(ipHash);
        entry.setLoaiThietBi(resolveDeviceType(request));
        entry.setUserAgent(resolveUserAgent(request, headerUserAgent));
        entry.setQuocGiaTinh(request != null ? trimMax(request.quocGiaTinh(), 80) : null);
        entry.setNghiNgoSpam(suspectedSpam);
        scans.save(entry);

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

    private String hashIp(String ip) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] encoded = digest.digest((ip == null ? "unknown" : ip).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(encoded);
        } catch (NoSuchAlgorithmException ex) {
            return "unknown";
        }
    }
}
