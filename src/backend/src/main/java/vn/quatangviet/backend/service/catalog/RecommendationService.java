package vn.quatangviet.backend.service.catalog;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.catalog.GiftCandidate;
import vn.quatangviet.backend.model.dto.catalog.GiftRecommendation;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.catalog.HopQuaRepository;
import vn.quatangviet.backend.service.common.Vnd;
import vn.quatangviet.backend.service.order.PricingCalculator;
import vn.quatangviet.backend.service.order.OrderLimits;
import vn.quatangviet.backend.service.premium.PremiumService;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.List;

@Service
public class RecommendationService {
    private static final Comparator<GiftCandidate> RANK = Comparator
            .comparing(GiftCandidate::delivered, Comparator.reverseOrder())
            .thenComparing(GiftCandidate::rating, Comparator.nullsLast(Comparator.reverseOrder()))
            .thenComparing(GiftCandidate::reviews, Comparator.reverseOrder())
            .thenComparing(GiftCandidate::id);

    private final HopQuaRepository products;
    private final PremiumService membership;
    private final PricingCalculator pricing;

    public RecommendationService(HopQuaRepository products, PremiumService membership, PricingCalculator pricing) {
        this.products = products;
        this.membership = membership;
        this.pricing = pricing;
    }

    @Transactional(readOnly = true)
    public List<GiftRecommendation> recommend(Long user, int quantity, long budget, String occasion,
                                              boolean logo, String recipient) {
        return recommend(user, quantity, budget, occasion, logo, recipient, false);
    }

    @Transactional(readOnly = true)
    public List<GiftRecommendation> recommend(Long user, int quantity, long budget, String occasion,
                                              boolean logo, String recipient, boolean cheap) {
        return recommend(user, quantity, budget, occasion, logo, recipient, cheap, false);
    }

    @Transactional(readOnly = true)
    public List<GiftRecommendation> recommend(Long user, int quantity, long budget, String occasion,
                                              boolean logo, String recipient, boolean cheap, boolean above) {
        if (quantity <= 0 || budget <= 0)
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Số lượng và ngân sách phải lớn hơn 0");
        String event = occasion == null ? "" : occasion.strip();
        if (event.length() > 50)
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Tên dịp tặng tối đa 50 ký tự");
        var label = RecipientLabels.parse(recipient);
        boolean member = logo && user != null && membership.isActive(user);
        BigDecimal threshold = BigDecimal.valueOf(budget);
        return products.findGiftCandidates(quantity, event, logo, label, TrangThaiDon.DELIVERED).stream()
                .filter(gift -> OrderLimits.fits(gift.price().multiply(BigDecimal.valueOf(quantity))))
                .sorted(RANK)
                .map(gift -> quote(gift, quantity, logo, member))
                .filter(gift -> OrderLimits.fits(gift.tongDuKien()) && (gift.tongDuKien().compareTo(threshold) > 0) == above)
                .sorted(cheap ? Comparator.comparing(GiftRecommendation::tongDuKien) : (a, b) -> 0)
                .limit(3)
                .toList();
    }

    private GiftRecommendation quote(GiftCandidate gift, int quantity, boolean logo, boolean member) {
        BigDecimal unit = Vnd.round(gift.price());
        BigDecimal rate = gift.discount() == null ? BigDecimal.ZERO : gift.discount();
        BigDecimal gross = unit.multiply(BigDecimal.valueOf(quantity));
        BigDecimal discount = pricing.boxDiscount(gross, rate, quantity);
        BigDecimal goods = gross.subtract(discount);
        BigDecimal fee = pricing.designCharge(logo, quantity, member || pricing.qualifiesForFreePremium(goods));
        BigDecimal stars = gift.rating() == null ? null
                : BigDecimal.valueOf(gift.rating()).setScale(1, RoundingMode.HALF_UP);
        return new GiftRecommendation(gift.id(), gift.name(), gift.slug(), gift.image(), quantity, unit,
                rate, discount, fee, goods.add(fee), stars, gift.reviews(), reason(gift, logo));
    }

    private String reason(GiftCandidate gift, boolean logo) {
        if (logo) return "Hỗ trợ logo và vừa ngân sách";
        if (gift.delivered() > 0) return "Đã giao cho khách và vừa ngân sách";
        return "Đủ số lượng và vừa ngân sách";
    }
}
