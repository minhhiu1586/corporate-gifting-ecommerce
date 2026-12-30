package vn.quatangviet.backend.service.premium;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.payment.PayOsWebhookResponse;
import vn.quatangviet.backend.model.dto.premium.PremiumCheckout;
import vn.quatangviet.backend.model.entity.GiaoDichPremium;
import vn.quatangviet.backend.repository.premium.GiaoDichPremiumRepository;
import vn.quatangviet.backend.service.payment.PaymentGateway;

import java.math.BigDecimal;

@Service
public class PremiumPaymentService {

    private static final long CODE_BASE = 80_000_000_000_000L;

    private final GiaoDichPremiumRepository purchases;
    private final PremiumService premium;
    private final PaymentGateway gateway;

    public PremiumPaymentService(GiaoDichPremiumRepository purchases, PremiumService premium, PaymentGateway gateway) {
        this.purchases = purchases;
        this.premium = premium;
        this.gateway = gateway;
    }

    @Transactional
    public Long reserve(Long userId) {
        var user = premium.lockOwner(userId);
        var now = PremiumPlan.now();
        return purchases.pendingId(userId, now).orElseGet(() ->
                purchases.save(new GiaoDichPremium(user, PremiumPlan.PRICE, now)).getId());
    }

    @Transactional
    public PremiumCheckout checkout(Long userId, Long id) {
        var purchase = lockedPurchase(id);
        if (!purchase.getNguoiDung().getMaNguoiDung().equals(userId)) {
            throw new AppException(ErrorCode.FORBIDDEN);
        }
        if (purchase.getHetHanLuc() != null || !purchase.getHanThanhToan().isAfter(PremiumPlan.now())) {
            throw new AppException(ErrorCode.ORDER_NOT_PAYABLE, "Vui lòng kiểm tra lại gói Premium");
        }
        long code = CODE_BASE + id;
        if (purchase.getCheckoutUrl() == null) {
            var link = gateway.createPayment(code, purchase.getSoTien(), "QTV Premium",
                    purchase.getHanThanhToan().atZone(PremiumPlan.ZONE));
            if (!purchase.getHanThanhToan().isAfter(PremiumPlan.now())) {
                throw new AppException(ErrorCode.PAYMENT_WINDOW_CLOSED);
            }
            purchase.attachLink(link.checkoutUrl(), link.qrCode());
        }
        return new PremiumCheckout(String.valueOf(code), purchase.getSoTien(), purchase.getCheckoutUrl(),
                purchase.getMaVietQr(), purchase.getHanThanhToan());
    }

    public static boolean isPremiumCode(String code) {
        return code.matches("8[0-9]{13}");
    }

    @Transactional(noRollbackFor = AppException.class)
    public PayOsWebhookResponse confirm(String code, BigDecimal amount, boolean success) {
        var purchase = lockedPurchase(Long.parseLong(code) - CODE_BASE);
        if (amount == null || purchase.getSoTien().compareTo(amount) != 0) {
            throw new AppException(ErrorCode.PAYMENT_AMOUNT_MISMATCH);
        }
        if (success && purchase.getHetHanLuc() == null) {
            Long owner = purchase.getNguoiDung().getMaNguoiDung();
            premium.lockOwner(owner);
            purchase.activate(PremiumPlan.now(), purchases.latestExpiry(owner), PremiumPlan.DAYS);
        }
        return new PayOsWebhookResponse(true, "PREMIUM-" + purchase.getId(),
                purchase.getHetHanLuc() == null ? "pending" : "paid");
    }

    private GiaoDichPremium lockedPurchase(Long id) {
        return purchases.findLockedById(id).orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
    }
}
