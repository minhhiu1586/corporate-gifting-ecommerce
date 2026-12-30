package vn.quatangviet.backend.service.auth;

import org.springframework.stereotype.Service;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.NhatKyAnToan;
import vn.quatangviet.backend.repository.auth.NhatKyAnToanRepository;
import vn.quatangviet.backend.security.IpHasher;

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
        entry.setIpBam(IpHasher.hash(clientIp));
        entry.setChiTiet(details);
        auditLogs.save(entry);
    }
}
