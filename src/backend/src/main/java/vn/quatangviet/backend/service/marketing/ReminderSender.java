package vn.quatangviet.backend.service.marketing;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.model.entity.MucGioHang;
import vn.quatangviet.backend.repository.auth.NguoiDungRepository;
import vn.quatangviet.backend.repository.marketing.SuKienDaLuuRepository;
import vn.quatangviet.backend.repository.order.MucGioHangRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.MonthDay;
import java.time.temporal.ChronoUnit;

@Service
public class ReminderSender {

    private final SuKienDaLuuRepository events;
    private final MucGioHangRepository cartItems;
    private final NguoiDungRepository users;
    private final BrevoEmailService emailService;
    private final String frontendBaseUrl;

    public ReminderSender(SuKienDaLuuRepository events, MucGioHangRepository cartItems, NguoiDungRepository users,
                          BrevoEmailService emailService, @Value("${app.frontend.base-url:http://localhost:3000}") String url) {
        this.events = events;
        this.cartItems = cartItems;
        this.users = users;
        this.emailService = emailService;
        this.frontendBaseUrl = url.replaceAll("/+$", "");
    }

    @Transactional
    public boolean sendEvent(Long id, LocalDate today) {
        var event = events.findLockedByMaSuKienAndTrangThaiTrue(id).orElse(null);
        if (event == null) {
            return false;
        }
        var original = event.getNgayDienRa();
        var anniversary = MonthDay.from(original);
        var occurrence = anniversary.atYear(Math.max(today.getYear(), original.getYear()));
        if (occurrence.isBefore(today)) {
            occurrence = anniversary.atYear(today.getYear() + 1);
        }
        long daysLeft = ChronoUnit.DAYS.between(today, occurrence);
        int lead = event.getNhacTruocSoNgay() == null ? 14 : event.getNhacTruocSoNgay();
        if (daysLeft > lead || Integer.valueOf(occurrence.getYear()).equals(event.getNamNhacGanNhat())) {
            return false;
        }
        var user = event.getNguoiDung();
        if (user == null || user.getEmail() == null || user.getEmail().isBlank()) {
            return false;
        }
        String shopUrl = frontendBaseUrl
                + "/products?utm_source=email&utm_medium=reminder&utm_campaign=event_reminder";
        String subject = "Nhắc lịch sự kiện: " + event.getTenSuKien() + " - Quà Tặng Việt";
        String html = "<p>Xin chào <b>" + escapeHtml(user.getHoTen()) + "</b>,</p>"
                + "<p>Sự kiện <b>" + escapeHtml(event.getTenSuKien()) + "</b> sẽ diễn ra vào ngày <b>"
                + occurrence + "</b> (còn " + daysLeft + " ngày).</p>"
                + "<p>Ghé Quà Tặng Việt để chuẩn bị hộp quà và thiệp QR sớm với mức chiết khấu tốt nhất nhé!</p>"
                + "<p><a href=\"" + shopUrl + "\">Khám phá hộp quà phù hợp</a></p>";
        if (!emailService.sendHtmlEmail(user.getEmail(), user.getHoTen(), subject, html)) {
            return false;
        }
        event.setNamNhacGanNhat(occurrence.getYear());
        return true;
    }

    @Transactional
    public boolean sendCart(Long userId, LocalDateTime cutoff) {
        var user = users.findLockedByMaNguoiDung(userId).orElse(null);
        if (user == null || user.getEmail() == null || user.getEmail().isBlank()) {
            return false;
        }
        var items = cartItems.findByNguoiDung_MaNguoiDungOrderByNgayTaoAsc(userId);
        if (items.stream().allMatch(MucGioHang::getDaGuiNhacBoQuen)
                || items.stream().anyMatch(item -> item.getNgayCapNhat().isAfter(cutoff))) {
            return false;
        }
        int totalBoxes = items.stream().mapToInt(MucGioHang::getSoLuong).sum();
        String cartUrl = frontendBaseUrl
                + "/cart?utm_source=email&utm_medium=reminder&utm_campaign=abandoned_cart";
        String subject = "Giỏ hàng quà tặng của bạn đang chờ hoàn tất - Quà Tặng Việt";
        String html = "<p>Xin chào <b>" + escapeHtml(user.getHoTen()) + "</b>,</p>"
                + "<p>Bạn vẫn còn <b>" + totalBoxes + " hộp quà</b> trong giỏ hàng tại Quà Tặng Việt.</p>"
                + "<p>Hoàn tất đặt hàng ngay để giữ tồn kho và ưu đãi chiết khấu theo số lượng!</p>"
                + "<p><a href=\"" + cartUrl + "\">Quay lại giỏ hàng</a></p>";
        if (!emailService.sendHtmlEmail(user.getEmail(), user.getHoTen(), subject, html)) {
            return false;
        }
        items.forEach(item -> item.setDaGuiNhacBoQuen(true));
        return true;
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
