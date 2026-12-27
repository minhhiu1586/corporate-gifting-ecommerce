package vn.quatangviet.backend.service.auth;

import org.springframework.stereotype.Service;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.NhatKyAnToan;
import vn.quatangviet.backend.repository.auth.NhatKyAnToanRepository;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

@Service
public class SecurityAuditService {

    private final NhatKyAnToanRepository auditLogs;

    public SecurityAuditService(NhatKyAnToanRepository auditLogs) {
        this.auditLogs = auditLogs;
    }

    public void recordEvent(
            NguoiDung user,
            String alertType,
            String severity,
            String endpoint,
            String clientIp,
            String details) {
        NhatKyAnToan entry = new NhatKyAnToan();
        entry.setNguoiDung(user);
        entry.setLoaiCanhBao(alertType);
        entry.setMucDo(severity);
        entry.setEndpoint(endpoint);
        entry.setIpBam(hashIp(clientIp));
        entry.setChiTiet(details);
        auditLogs.save(entry);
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
