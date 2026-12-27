package vn.quatangviet.backend.model.dto.order;

import java.math.BigDecimal;

public record CartItemUpdateResponse(
        boolean capNhatThanhCong,
        BigDecimal tongTienMoi) {
}
