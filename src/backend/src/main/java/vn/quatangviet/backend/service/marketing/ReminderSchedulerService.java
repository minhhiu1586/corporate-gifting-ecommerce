package vn.quatangviet.backend.service.marketing;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.model.dto.marketing.ReminderRunResponse;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.model.entity.NguoiDung;
import vn.quatangviet.backend.model.entity.SuKienDaLuu;
import vn.quatangviet.backend.repository.marketing.SuKienDaLuuRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ReminderSchedulerService {

    private final SuKienDaLuuRepository events;
    private final MucGioHangRepository cartItems;
    private final BrevoEmailService emailService;
    private final String frontendBaseUrl;

    public ReminderSchedulerService(
            SuKienDaLuuRepository events,
            MucGioHangRepository cartItems,
            BrevoEmailService emailService) {
        this(events, cartItems, emailService, "http://localhost:3000");
    }

    @Autowired
    public ReminderSchedulerService(
            SuKienDaLuuRepository events,
            MucGioHangRepository cartItems,
            BrevoEmailService emailService,
            @Value("${app.frontend.base-url:http://localhost:3000}") String frontendBaseUrl) {
        this.events = events;
        this.cartItems = cartItems;
        this.emailService = emailService;
        this.frontendBaseUrl = frontendBaseUrl.replaceAll("/+$", "");
    }

    @Scheduled(cron = "0 0 8 * * *", zone = "Asia/Ho_Chi_Minh")
    @Transactional
    public int sendEventReminders() {
        LocalDate today = LocalDate.now();
        int currentYear = today.getYear();
        int sentCount = 0;

        for (SuKienDaLuu event : events.findByTrangThaiTrue()) {
            if (isDueForReminder(event, today, currentYear)) {
                NguoiDung user = event.getNguoiDung();
                if (user == null || user.getEmail() == null || user.getEmail().isBlank()) {
                    continue;
                }
                long daysLeft = ChronoUnit.DAYS.between(today, event.getNgayDienRa());
                String shopUrl = frontendBaseUrl
                        + "/products?utm_source=email&utm_medium=reminder&utm_campaign=event_reminder";
                String subject = "Nhắc lịch sự kiện: " + event.getTenSuKien() + " - Quà Tặng Việt";
                String html = "<p>Xin chào <b>" + escapeHtml(user.getHoTen()) + "</b>,</p>"
                        + "<p>Sự kiện <b>" + escapeHtml(event.getTenSuKien()) + "</b> sẽ diễn ra vào ngày <b>"
                        + event.getNgayDienRa() + "</b> (còn " + Math.max(0, daysLeft) + " ngày).</p>"
                        + "<p>Ghé Quà Tặng Việt để chuẩn bị hộp quà và thiệp QR sớm với mức chiết khấu tốt nhất nhé!</p>"
                        + "<p><a href=\"" + shopUrl + "\">Khám phá hộp quà phù hợp</a></p>";
                if (emailService.sendHtmlEmail(user.getEmail(), user.getHoTen(), subject, html)) {
                    event.setNamNhacGanNhat(currentYear);
                    events.save(event);
                    sentCount++;
                }
            }
        }
        return sentCount;
    }

    @Scheduled(cron = "0 0 * * * *", zone = "Asia/Ho_Chi_Minh")
    @Transactional
    public int sendAbandonedCartReminders() {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(24);
        List<MucGioHang> staleItems = cartItems.findByDaGuiNhacBoQuenFalseAndNgayCapNhatBefore(cutoff);
        if (staleItems.isEmpty()) {
            return 0;
        }

        Map<NguoiDung, List<MucGioHang>> byUser = staleItems.stream()
                .collect(Collectors.groupingBy(MucGioHang::getNguoiDung));

        int sentCount = 0;
        for (Map.Entry<NguoiDung, List<MucGioHang>> entry : byUser.entrySet()) {
            NguoiDung user = entry.getKey();
            if (user == null || user.getEmail() == null || user.getEmail().isBlank()) {
                continue;
            }
            List<MucGioHang> items = entry.getValue();
            int totalBoxes = items.stream().mapToInt(MucGioHang::getSoLuong).sum();
            String cartUrl = frontendBaseUrl
                    + "/cart?utm_source=email&utm_medium=reminder&utm_campaign=abandoned_cart";
            String subject = "Giỏ hàng quà tặng của bạn đang chờ hoàn tất - Quà Tặng Việt";
            String html = "<p>Xin chào <b>" + escapeHtml(user.getHoTen()) + "</b>,</p>"
                    + "<p>Bạn vẫn còn <b>" + totalBoxes + " hộp quà</b> trong giỏ hàng tại Quà Tặng Việt.</p>"
                    + "<p>Hoàn tất đặt hàng ngay để giữ tồn kho và ưu đãi chiết khấu theo số lượng!</p>"
                    + "<p><a href=\"" + cartUrl + "\">Quay lại giỏ hàng</a></p>";
            if (emailService.sendHtmlEmail(user.getEmail(), user.getHoTen(), subject, html)) {
                for (MucGioHang item : items) {
                    item.setDaGuiNhacBoQuen(true);
                }
                cartItems.saveAll(items);
                sentCount++;
            }
        }
        return sentCount;
    }

    @Transactional
    public ReminderRunResponse runAllNow() {
        return new ReminderRunResponse(sendEventReminders(), sendAbandonedCartReminders());
    }

    private boolean isDueForReminder(SuKienDaLuu event, LocalDate today, int currentYear) {
        if (event.getNamNhacGanNhat() != null && event.getNamNhacGanNhat() == currentYear) {
            return false;
        }
        long daysUntil = ChronoUnit.DAYS.between(today, event.getNgayDienRa());
        int leadDays = event.getNhacTruocSoNgay() != null ? event.getNhacTruocSoNgay() : 14;
        return daysUntil >= 0 && daysUntil <= leadDays;
    }

    private String escapeHtml(String value) {
        if (value == null) {
            return "";
        }
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
