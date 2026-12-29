package vn.quatangviet.backend.service.premium;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import vn.quatangviet.backend.repository.premium.GiaoDichPremiumRepository;

@Component
public class PremiumReminder {

    private final GiaoDichPremiumRepository purchases;
    private final PremiumReminderSender sender;

    public PremiumReminder(GiaoDichPremiumRepository purchases, PremiumReminderSender sender) {
        this.purchases = purchases;
        this.sender = sender;
    }

    @Scheduled(cron = "0 0 9 * * *", zone = "Asia/Ho_Chi_Minh")
    public void remind() {
        var now = PremiumPlan.now();
        purchases.remindersDue(now, now.toLocalDate().plusDays(4).atStartOfDay()).forEach(sender::send);
    }
}
