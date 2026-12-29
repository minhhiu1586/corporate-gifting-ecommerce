package vn.quatangviet.backend.service.premium;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.repository.premium.GiaoDichPremiumRepository;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;

import java.time.format.DateTimeFormatter;

@Service
public class PremiumReminderSender {

    private final GiaoDichPremiumRepository purchases;
    private final BrevoEmailService mail;

    public PremiumReminderSender(GiaoDichPremiumRepository purchases, BrevoEmailService mail) {
        this.purchases = purchases;
        this.mail = mail;
    }

    @Transactional
    public void send(Long id) {
        var purchase = purchases.findLockedById(id).orElseThrow();
        var expiry = purchase.getHetHanLuc();
        var user = purchase.getNguoiDung();
        var now = PremiumPlan.now();
        if (purchase.isDaNhac() || expiry == null || !expiry.isAfter(now)
                || expiry.toLocalDate().isAfter(now.toLocalDate().plusDays(3))
                || !expiry.equals(purchases.latestExpiry(user.getMaNguoiDung()))) {
            return;
        }
        String date = expiry.format(DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy"));
        String message = "<p>Gói Premium của bạn sẽ hết hạn lúc " + date + " (giờ Việt Nam).</p>"
                + "<p>Bạn có thể gia hạn trong tài khoản. Gói không tự động trừ tiền.</p>";
        if (mail.sendHtmlEmail(user.getEmail(), user.getHoTen(), "Gói Premium sắp hết hạn", message)) {
            purchase.markReminded();
        }
    }
}
