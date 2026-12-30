package vn.quatangviet.backend.model.dto.review;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.fasterxml.jackson.databind.util.StdConverter;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ReviewRequest(
        @NotNull(message = "Vui lòng chọn từ 1 đến 5 sao")
        @Min(value = 1, message = "Vui lòng chọn ít nhất 1 sao")
        @Max(value = 5, message = "Chỉ được chọn tối đa 5 sao")
        @JsonDeserialize(converter = Stars.class)
        Integer soSao,
        @Size(max = 1000, message = "Nhận xét tối đa 1.000 ký tự")
        String nhanXet) {

    public static class Stars extends StdConverter<JsonNode, Integer> {
        @Override
        public Integer convert(JsonNode value) {
            return value.isIntegralNumber() && value.canConvertToInt() ? value.intValue() : null;
        }
    }
}
