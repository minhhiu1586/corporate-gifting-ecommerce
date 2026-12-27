package vn.quatangviet.backend.service.auth;

import vn.quatangviet.backend.model.dto.auth.RegisterRequest;

import java.util.Locale;

final class RegistrationNormalizer {

    private RegistrationNormalizer() {}

    static RegisterRequest normalize(RegisterRequest input) {
        String email = strip(input.email());
        String role = input.vaiTro() == null ? null : input.vaiTro().strip().toUpperCase(Locale.ROOT);
        boolean corporate = "DOANH_NGHIEP".equals(role);

        return new RegisterRequest(
            email == null ? null : email.toLowerCase(Locale.ROOT),
            input.password(),
            strip(input.hoTen()),
            strip(input.soDienThoai()),
            role,
            corporate ? strip(input.tenCongTy()) : null,
            corporate ? normalizeTaxCode(input.maSoThue()) : null
        );
    }

    private static String normalizeTaxCode(String value) {
        String code = strip(value);
        if (code != null && code.matches("[0-9]{13}")) {
            return code.substring(0, 10) + "-" + code.substring(10);
        }
        return code;
    }

    private static String strip(String value) {
        return value == null ? null : value.strip();
    }
}
