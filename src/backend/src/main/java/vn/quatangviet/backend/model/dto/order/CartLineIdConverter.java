package vn.quatangviet.backend.model.dto.order;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.util.StdConverter;

public class CartLineIdConverter extends StdConverter<JsonNode, Long> {

    @Override
    public Long convert(JsonNode value) {
        return value.isIntegralNumber() && value.canConvertToLong() ? value.longValue() : null;
    }
}
