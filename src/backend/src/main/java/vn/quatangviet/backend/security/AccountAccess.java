package vn.quatangviet.backend.security;

import org.springframework.stereotype.Service;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;

@Service
public class AccountAccess {
    private final NguoiDungRepository users;

    public AccountAccess(NguoiDungRepository users) {
        this.users = users;
    }

    public ErrorCode rejection(Long userId, String role) {
        var user = users.findById(userId).orElse(null);
        if (user == null) return ErrorCode.UNAUTHORIZED;
        if (!"ACTIVE".equals(user.getTrangThai())) return ErrorCode.ACCOUNT_DISABLED;
        if (role == null || !role.equals(user.getVaiTro())) return ErrorCode.UNAUTHORIZED;
        return null;
    }
}
