package vn.quatangviet.backend.mapper;

import org.springframework.stereotype.Component;
import vn.quatangviet.backend.model.dto.auth.RegisterRequest;
import vn.quatangviet.backend.model.dto.auth.UserInfoResponse;
import vn.quatangviet.backend.model.entity.NguoiDung;

@Component
public class NguoiDungMapper {

    public NguoiDung toNewUser(RegisterRequest request, String passwordHash) {
        NguoiDung user = new NguoiDung();
        user.setEmail(request.email());
        user.setMatKhauBam(passwordHash);
        user.setHoTen(request.hoTen());
        user.setSoDienThoai(request.soDienThoai());
        if ("DOANH_NGHIEP".equals(request.vaiTro())) {
            user.setVaiTro("DOANH_NGHIEP");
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
