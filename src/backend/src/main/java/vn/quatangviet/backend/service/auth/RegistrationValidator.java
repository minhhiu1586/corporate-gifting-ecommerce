package vn.quatangviet.backend.service.auth;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.Errors;
import org.springframework.validation.Validator;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.model.dto.auth.RegisterRequest;

import java.util.regex.Pattern;

@Component
public class RegistrationValidator {

    private static final Pattern TAX_CODE = Pattern.compile("[0-9]{10}(-[0-9]{3})?");
    private final Validator validator;

    public RegistrationValidator(@Qualifier("mvcValidator") Validator validator) {
        this.validator = validator;
    }

    public RegisterRequest normalizeAndValidate(RegisterRequest input) {
        RegisterRequest request = RegistrationNormalizer.normalize(input);
        Errors errors = new BeanPropertyBindingResult(request, "registerRequest");
        validator.validate(request, errors);
        if ("DOANH_NGHIEP".equals(request.vaiTro())) {
            validateCompany(request, errors);
        }
        if (errors.hasErrors()) {
            throw AppException.validation(errors);
        }
        return request;
    }

    private void validateCompany(RegisterRequest request, Errors errors) {
        if (request.tenCongTy() == null || request.tenCongTy().isEmpty()) {
            errors.rejectValue("tenCongTy", "NotBlank", "Vui lòng nhập tên công ty");
        } else if (request.tenCongTy().length() < 2) {
            errors.rejectValue("tenCongTy", "Size", "Tên công ty cần ít nhất 2 ký tự");
        }

        if (request.maSoThue() == null || request.maSoThue().isEmpty()) {
            errors.rejectValue("maSoThue", "NotBlank", "Vui lòng nhập mã số thuế");
        } else if (!TAX_CODE.matcher(request.maSoThue()).matches()) {
            errors.rejectValue("maSoThue", "Pattern", "Mã số thuế chưa đúng định dạng");
        }
    }
}
