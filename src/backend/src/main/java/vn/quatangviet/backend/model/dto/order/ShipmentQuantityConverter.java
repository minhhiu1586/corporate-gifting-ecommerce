package vn.quatangviet.backend.model.dto.order;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.util.StdConverter;

public class ShipmentQuantityConverter extends StdConverter<JsonNode, Integer> {

    @Override
    public Integer convert(JsonNode value) {
        return value.isIntegralNumber() && value.canConvertToInt() ? value.intValue() : null;
    }
}
