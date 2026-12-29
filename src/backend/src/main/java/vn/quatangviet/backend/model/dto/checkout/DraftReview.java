package vn.quatangviet.backend.model.dto.checkout;

import vn.quatangviet.backend.model.dto.marketing.VoucherValidateResponse;
import vn.quatangviet.backend.model.dto.order.CartResponse;
import vn.quatangviet.backend.model.dto.order.ShippingQuoteResponse;

import java.util.List;

public record DraftReview(CartResponse gioHang, boolean gioHangThayDoi, boolean canPhanBoLai,
                          List<String> loiTonKho, VoucherValidateResponse voucher,
                          ShippingQuoteResponse phiGiaoHang) {
}
