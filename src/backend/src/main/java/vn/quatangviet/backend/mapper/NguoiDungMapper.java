package vn.quatangviet.backend.mapper;

import org.springframework.stereotype.Component;
import vn.quatangviet.backend.model.dto.UserInfoResponse;
import vn.quatangviet.backend.model.entity.NguoiDung;

@Component
public class NguoiDungMapper {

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
