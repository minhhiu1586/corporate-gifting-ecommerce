package vn.quatangviet.backend.service.auth;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.auth.AdminUserItemResponse;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;

import java.util.List;
import java.util.Locale;

@Service
public class AdminUserService {

    private final NguoiDungRepository users;
    private final SecurityAuditService auditService;

    public AdminUserService(NguoiDungRepository users, SecurityAuditService auditService) {
        this.users = users;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<AdminUserItemResponse> listUsers() {
        return users.findAll(Sort.by(Sort.Order.desc("ngayTao"), Sort.Order.desc("maNguoiDung")))
                .stream()
                .map(this::toItem)
                .toList();
    }

    @Transactional
    public AdminUserItemResponse updateStatus(
            Long userId,
            String rawStatus,
            Long adminId,
            String clientIp) {
        if (adminId != null && adminId.equals(userId)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Không thể tự khóa tài khoản đang đăng nhập");
        }
        String normalized = rawStatus == null ? "" : rawStatus.trim().toUpperCase(Locale.ROOT);
        if (!"ACTIVE".equals(normalized) && !"LOCKED".equals(normalized)) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, "trangThai", "Trạng thái tài khoản không hợp lệ");
        }
        NguoiDung target = users.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
        target.setTrangThai(normalized);
        if ("ACTIVE".equals(normalized)) {
            target.setKhoaDenLuc(null);
            target.setSoLanSaiMk(0);
        }
        NguoiDung saved = users.save(target);

        NguoiDung admin = adminId != null ? users.findById(adminId).orElse(null) : null;
        auditService.recordEvent(
                admin,
                "ADMIN_ACTION",
                "MEDIUM",
                "/api/v1/admin/users/" + saved.getMaNguoiDung() + "/status",
                clientIp,
                ("ACTIVE".equals(normalized) ? "Mở khóa" : "Khóa") + " tài khoản " + saved.getEmail()
        );
        return toItem(saved);
    }

    private AdminUserItemResponse toItem(NguoiDung u) {
        return new AdminUserItemResponse(
                u.getMaNguoiDung(),
                u.getEmail(),
                u.getHoTen(),
                u.getSoDienThoai(),
                u.getVaiTro(),
                u.getTenCongTy(),
                u.getMaSoThue(),
                u.getTrangThai(),
                u.getNgayTao()
        );
    }
}
