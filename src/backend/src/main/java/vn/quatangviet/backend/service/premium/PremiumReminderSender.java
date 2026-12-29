package vn.quatangviet.backend.service.premium;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.repository.premium.GiaoDichPremiumRepository;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;

import java.time.format.DateTimeFormatter;

@Service
public class PremiumReminderSender {

    private final GiaoDichPremiumRepository purchases;
    private final BrevoEmailService mail;
    private final String frontendBaseUrl;

    public PremiumReminderSender(GiaoDichPremiumRepository purchases, BrevoEmailService mail) {
        this(purchases, mail, "http://localhost:3000");
    }

    @Autowired
    public PremiumReminderSender(
            GiaoDichPremiumRepository purchases,
            BrevoEmailService mail,
            @Value("${app.frontend.base-url:http://localhost:3000}") String frontendBaseUrl) {
        this.purchases = purchases;
        this.mail = mail;
        this.frontendBaseUrl = frontendBaseUrl.replaceAll("/+$", "");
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
        String renewUrl = frontendBaseUrl
                + "/account/premium?utm_source=email&utm_medium=reminder&utm_campaign=premium_renewal";
        String message = "<p>Gói Premium của bạn sẽ hết hạn lúc " + date + " (giờ Việt Nam).</p>"
                + "<p>Bạn có thể gia hạn trong tài khoản. Gói không tự động trừ tiền.</p>"
                + "<p><a href=\"" + renewUrl + "\">Gia hạn gói Premium</a></p>";
        if (mail.sendHtmlEmail(user.getEmail(), user.getHoTen(), "Gói Premium sắp hết hạn", message)) {
            purchase.markReminded();
        }
    }
}
