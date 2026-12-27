package vn.quatangviet.backend.service.order;

import org.springframework.stereotype.Component;
import vn.quatangviet.backend.model.dto.order.CartItemDto;
import vn.quatangviet.backend.model.dto.order.CartResponse;
import vn.quatangviet.backend.model.entity.ChietKhauSoLuong;
import vn.quatangviet.backend.model.entity.HopQua;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.model.entity.ThietKeCaNhan;
import vn.quatangviet.backend.repository.catalog.ChietKhauSoLuongRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class PricingCalculator {

    public static final BigDecimal FREE_PREMIUM_THRESHOLD = new BigDecimal("10000000");
    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private final ChietKhauSoLuongRepository discounts;

    public PricingCalculator(ChietKhauSoLuongRepository discounts) {
        this.discounts = discounts;
    }

    public CartResponse calculateCart(List<MucGioHang> cartItems) {
        if (cartItems.isEmpty()) {
            return new CartResponse(
                    List.of(), 0,
                    BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                    false, BigDecimal.ZERO
            );
        }

        Map<Long, Integer> totalQtyByProduct = new HashMap<>();
        for (MucGioHang item : cartItems) {
            Long productId = item.getHopQua().getMaHopQua();
            totalQtyByProduct.merge(productId, item.getSoLuong(), Integer::sum);
        }

        Map<Long, BigDecimal> discountPercentByProduct = new HashMap<>();
        for (Map.Entry<Long, Integer> entry : totalQtyByProduct.entrySet()) {
            BigDecimal percent = resolveDiscountPercent(entry.getKey(), entry.getValue());
            discountPercentByProduct.put(entry.getKey(), percent);
        }

        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal totalQuantityDiscount = BigDecimal.ZERO;
        BigDecimal rawPremiumTotal = BigDecimal.ZERO;
        int totalBoxes = 0;

        List<CartItemDto> lineDtos = new ArrayList<>();
        for (MucGioHang item : cartItems) {
            HopQua product = item.getHopQua();
            ThietKeCaNhan design = item.getThietKeCaNhan();
            int qty = item.getSoLuong();
            totalBoxes += qty;

            BigDecimal unitPrice = product.getGiaCoBan();
            BigDecimal grossLine = unitPrice.multiply(BigDecimal.valueOf(qty));
            BigDecimal percent = discountPercentByProduct.getOrDefault(product.getMaHopQua(), BigDecimal.ZERO);
            BigDecimal lineDiscount = grossLine.multiply(percent)
                    .divide(HUNDRED, 2, RoundingMode.HALF_UP);
            BigDecimal unitPremium = design != null && design.getPhuPhiPremium() != null
                    ? design.getPhuPhiPremium()
                    : BigDecimal.ZERO;
            BigDecimal linePremium = unitPremium.multiply(BigDecimal.valueOf(qty));

            subtotal = subtotal.add(grossLine);
            totalQuantityDiscount = totalQuantityDiscount.add(lineDiscount);
            rawPremiumTotal = rawPremiumTotal.add(linePremium);

            BigDecimal lineNet = grossLine.subtract(lineDiscount).add(linePremium);
            lineDtos.add(new CartItemDto(
                    item.getMaMucGioHang(),
                    product.getMaHopQua(),
                    product.getTenHopQua(),
                    product.getDuongDanSlug(),
                    product.getAnhDaiDienUrl(),
                    design != null ? design.getMaThietKe() : null,
                    design != null ? design.getTenThietKe() : null,
                    qty,
                    product.getTonKho(),
                    unitPrice,
                    percent,
                    linePremium,
                    lineNet
            ));
        }

        BigDecimal afterQuantityDiscount = subtotal.subtract(totalQuantityDiscount);
        boolean freePremium = afterQuantityDiscount.compareTo(FREE_PREMIUM_THRESHOLD) >= 0;
        BigDecimal finalPremium = freePremium ? BigDecimal.ZERO : rawPremiumTotal;
        BigDecimal estimatedTotal = afterQuantityDiscount.add(finalPremium);

        return new CartResponse(
                lineDtos,
                totalBoxes,
                subtotal,
                totalQuantityDiscount,
                finalPremium,
                freePremium,
                estimatedTotal
        );
    }

    public BigDecimal resolveDiscountPercent(Long productId, int totalQty) {
        List<ChietKhauSoLuong> tiers = discounts
                .findByHopQua_MaHopQuaAndTrangThaiTrueOrderBySoLuongToiThieuAsc(productId);
        BigDecimal best = BigDecimal.ZERO;
        for (ChietKhauSoLuong tier : tiers) {
            if (tier.getSoLuongToiThieu() <= totalQty) {
                best = tier.getPhanTramGiam();
            }
        }
        return best;
    }
}
