package vn.quatangviet.backend.mapper;

import org.springframework.stereotype.Component;
import vn.quatangviet.backend.model.dto.RegisterRequest;
import vn.quatangviet.backend.model.dto.UserInfoResponse;
import vn.quatangviet.backend.model.entity.NguoiDung;

@Component
public class NguoiDungMapper {

    public NguoiDung toNewUser(RegisterRequest request, String normalizedEmail, String passwordHash) {
        NguoiDung user = new NguoiDung();
        user.setEmail(normalizedEmail);
        user.setMatKhauBam(passwordHash);
        user.setHoTen(request.hoTen());
        user.setSoDienThoai(request.soDienThoai());
        user.setVaiTro(request.corporateAccount() ? "DOANH_NGHIEP" : "KHACH_HANG");
        if (request.corporateAccount()) {
            user.setTenCongTy(request.tenCongTy());
            user.setMaSoThue(request.maSoThue());
        }
        return user;
    }

    public UserInfoResponse toUserInfo(NguoiDung user) {
        return new UserInfoResponse(
            user.getMaNguoiDung(),
            user.getEmail(),
            user.getHoTen(),
            user.getSoDienThoai(),
            user.getVaiTro(),
            user.getTenCongTy(),
            user.getMaSoThue()
        );
    }
}
