package vn.quatangviet.backend.service.marketing;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import vn.quatangviet.backend.model.dto.marketing.ReminderRunResponse;
import vn.quatangviet.backend.repository.marketing.SuKienDaLuuRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

@Service
public class ReminderSchedulerService {

    private static final String ZONE = "Asia/Ho_Chi_Minh";
    private final SuKienDaLuuRepository events;
    private final MucGioHangRepository cartItems;
    private final ReminderSender sender;

    public ReminderSchedulerService(SuKienDaLuuRepository events, MucGioHangRepository cartItems, ReminderSender sender) {
        this.events = events;
        this.cartItems = cartItems;
        this.sender = sender;
    }

    @Scheduled(cron = "0 0 8 * * *", zone = ZONE)
    public int sendEventReminders() {
        var today = LocalDate.now(ZoneId.of(ZONE));
        return (int) events.activeIds().stream().filter(id -> sender.sendEvent(id, today)).count();
    }

    @Scheduled(cron = "0 0 * * * *", zone = ZONE)
    public int sendAbandonedCartReminders() {
        var cutoff = LocalDateTime.now(ZoneId.of(ZONE)).minusHours(24);
        return (int) cartItems.abandonedCartOwners(cutoff).stream().filter(id -> sender.sendCart(id, cutoff)).count();
    }

    public ReminderRunResponse runAllNow() {
        return new ReminderRunResponse(sendEventReminders(), sendAbandonedCartReminders());
    }
}
