package vn.quatangviet.backend.service.order;

import org.springframework.stereotype.Component;
import vn.quatangviet.backend.model.dto.order.CartItemDto;
import vn.quatangviet.backend.model.dto.order.CartResponse;
import vn.quatangviet.backend.model.entity.ChietKhauSoLuong;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.repository.catalog.ChietKhauSoLuongRepository;
import vn.quatangviet.backend.service.common.Vnd;
import vn.quatangviet.backend.service.premium.PremiumPlan;
import vn.quatangviet.backend.service.premium.PremiumService;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Component
public class PricingCalculator {

    private static final BigDecimal FREE_PREMIUM_THRESHOLD = new BigDecimal("10000000");

    private final ChietKhauSoLuongRepository discounts;
    private final PremiumService membership;

    public PricingCalculator(ChietKhauSoLuongRepository discounts, PremiumService premium) {
        this.discounts = discounts;
        this.membership = premium;
    }

    public CartResponse calculateCart(Long userId, List<MucGioHang> cartItems) {
        var byProduct = cartItems.stream().collect(Collectors.groupingBy(item -> item.getHopQua().getMaHopQua()));
        Map<Long, BigDecimal> rates = new HashMap<>();
        Map<MucGioHang, BigDecimal> lineDiscounts = new HashMap<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal totalDiscount = BigDecimal.ZERO;
        int totalBoxes = 0;

        for (var group : byProduct.entrySet()) {
            var items = group.getValue();
            int quantity = items.stream().mapToInt(MucGioHang::getSoLuong).sum();
            BigDecimal rate = resolveDiscountPercent(group.getKey(), quantity);
            rates.put(group.getKey(), rate);
            totalBoxes += quantity;
            subtotal = subtotal.add(unitPrice(items.get(0)).multiply(BigDecimal.valueOf(quantity)));
            totalDiscount = totalDiscount.add(allocateDiscount(items, rate, lineDiscounts));
        }

        BigDecimal merchandise = subtotal.subtract(totalDiscount);
        boolean freePremium = qualifiesForFreePremium(merchandise)
                || (!cartItems.isEmpty() && membership.isActive(userId));
        BigDecimal totalPremium = BigDecimal.ZERO;
        List<CartItemDto> lines = new ArrayList<>();
        for (var item : cartItems) {
            var rate = rates.get(item.getHopQua().getMaHopQua());
            var line = priceLine(item, rate, lineDiscounts.get(item), freePremium);
            lines.add(line);
            totalPremium = totalPremium.add(line.phuPhiPremium());
        }
        return new CartResponse(lines, totalBoxes, subtotal, totalDiscount, totalPremium,
                freePremium, merchandise.add(totalPremium));
    }

    public boolean qualifiesForFreePremium(BigDecimal merchandise) {
        return merchandise.compareTo(FREE_PREMIUM_THRESHOLD) >= 0;
    }

    public BigDecimal quantityDiscount(BigDecimal subtotal, BigDecimal rate) {
        return Vnd.round(subtotal.multiply(rate).movePointLeft(2));
    }

    public BigDecimal boxDiscount(BigDecimal gross, BigDecimal rate, int quantity) {
        return quantityDiscount(gross, rate).min(gross.subtract(BigDecimal.valueOf(quantity)).max(BigDecimal.ZERO));
    }

    public BigDecimal designCharge(boolean premium, int quantity, boolean free) {
        return PremiumPlan.designFee(premium && !free).multiply(BigDecimal.valueOf(quantity));
    }

    private BigDecimal allocateDiscount(List<MucGioHang> items, BigDecimal rate,
                                        Map<MucGioHang, BigDecimal> lineDiscounts) {
        items.sort(Comparator.comparing(MucGioHang::getMaMucGioHang, Comparator.nullsLast(Long::compareTo)));
        BigDecimal unit = unitPrice(items.get(0));
        BigDecimal allocated = BigDecimal.ZERO;
        int quantity = 0;
        for (var item : items) {
            quantity += item.getSoLuong();
            BigDecimal cumulative = boxDiscount(unit.multiply(BigDecimal.valueOf(quantity)), rate, quantity);
            lineDiscounts.put(item, cumulative.subtract(allocated));
            allocated = cumulative;
        }
        return allocated;
    }

    private CartItemDto priceLine(MucGioHang item, BigDecimal rate, BigDecimal discount, boolean freePremium) {
        var product = item.getHopQua();
        var design = item.getThietKeCaNhan();
        BigDecimal price = unitPrice(item);
        BigDecimal quantity = BigDecimal.valueOf(item.getSoLuong());
        BigDecimal premium = designCharge(design != null && design.usesPremium(), item.getSoLuong(), freePremium);
        BigDecimal amount = price.multiply(quantity).subtract(discount).add(premium);
        return new CartItemDto(item.getMaMucGioHang(), product.getMaHopQua(), product.getTenHopQua(),
                product.getDuongDanSlug(), product.getAnhDaiDienUrl(),
                design != null ? design.getMaThietKe() : null, design != null ? design.getTenThietKe() : null,
                item.getSoLuong(), product.getTonKho(), price, rate, premium, amount);
    }

    private BigDecimal unitPrice(MucGioHang item) {
        return Vnd.round(item.getHopQua().getGiaCoBan());
    }

    private BigDecimal resolveDiscountPercent(Long productId, int totalQty) {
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
