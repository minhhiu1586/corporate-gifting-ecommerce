package vn.quatangviet.backend.model.dto.marketing;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@JsonIgnoreProperties("tamTinh")
public record VoucherValidateRequest(
        @NotBlank(message = "Vui lòng nhập mã giảm giá")
        @Size(max = 30, message = "Mã giảm giá không vượt quá 30 ký tự")
        String maCode) {
}
