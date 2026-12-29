package vn.quatangviet.backend.service.order;

import org.springframework.stereotype.Component;
import vn.quatangviet.backend.model.dto.checkout.DraftReview;
import vn.quatangviet.backend.model.dto.checkout.DraftShipment;
import vn.quatangviet.backend.model.dto.order.ShipmentQuoteItemRequest;
import vn.quatangviet.backend.model.dto.order.ShippingQuoteResponse;
import vn.quatangviet.backend.model.entity.DraftCartItem;
import vn.quatangviet.backend.model.entity.DraftSnapshot;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.service.marketing.VoucherService;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Component
public class DraftReviewer {

    private final PricingCalculator pricing;
    private final ShippingCalculator shipping;
    private final VoucherService vouchers;

    public DraftReviewer(PricingCalculator pricing, ShippingCalculator shipping, VoucherService vouchers) {
        this.pricing = pricing;
        this.shipping = shipping;
        this.vouchers = vouchers;
    }

    public DraftReview review(Long userId, DraftSnapshot saved, List<MucGioHang> items) {
        var cart = pricing.calculateCart(userId, items);
        var code = saved.form().maVoucher();
        var voucher = code == null || code.isBlank() || items.isEmpty()
                ? null : vouchers.previewVoucher(code, cart);
        var points = saved.form().shipments();
        long assigned = points.stream().filter(p -> p.soHopGiao() != null)
                .mapToLong(p -> p.soHopGiao().longValueExact()).sum();
        boolean reallocate = points.isEmpty() || points.stream().anyMatch(p -> p.soHopGiao() == null)
                || assigned != cart.tongSoLuong();
        var quote = reallocate ? null : quoteShipping(points);
        boolean changed = !saved.items().equals(DraftCartItem.snapshot(items));
        return new DraftReview(cart, changed, reallocate, stockWarnings(items), voucher, quote);
    }

    private ShippingQuoteResponse quoteShipping(List<DraftShipment> points) {
        var requests = new ArrayList<ShipmentQuoteItemRequest>();
        for (var point : points) {
            if (point.tinhThanh() == null || point.tinhThanh().isBlank()
                    || point.viDo() == null || point.kinhDo() == null) {
                return null;
            }
            requests.add(new ShipmentQuoteItemRequest(point.tinhThanh(), point.viDo(),
                    point.kinhDo(), point.soHopGiao().intValueExact()));
        }
        return shipping.quoteShipments(requests);
    }

    private List<String> stockWarnings(List<MucGioHang> items) {
        var warnings = new ArrayList<String>();
        var quantities = items.stream().collect(Collectors.groupingBy(
                MucGioHang::getHopQua, Collectors.summingLong(MucGioHang::getSoLuong)));
        quantities.forEach((product, quantity) -> {
            if (!"ACTIVE".equalsIgnoreCase(product.getTrangThai())) {
                warnings.add(product.getTenHopQua() + " đã ngừng bán");
            } else if (quantity > product.getTonKho()) {
                warnings.add(product.getTenHopQua() + " chỉ còn " + product.getTonKho() + " hộp");
            }
        });
        return warnings;
    }
}
