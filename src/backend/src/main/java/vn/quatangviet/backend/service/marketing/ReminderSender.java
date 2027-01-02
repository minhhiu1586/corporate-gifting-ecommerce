package vn.quatangviet.backend.service.marketing;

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

    public ReminderSender(SuKienDaLuuRepository events, MucGioHangRepository cartItems, NguoiDungRepository users,
                          BrevoEmailService emailService) {
        this.events = events;
        this.cartItems = cartItems;
        this.users = users;
        this.emailService = emailService;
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
        String subject = "Nhắc lịch: " + event.getTenSuKien().replace('\r', ' ').replace('\n', ' ');
        String html = ShopEmail.event(user.getHoTen(), event.getTenSuKien(), occurrence, daysLeft);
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
        String subject = "Giỏ hàng của bạn có " + totalBoxes + " hộp quà";
        String html = ShopEmail.cart(user.getHoTen(), totalBoxes);
        if (!emailService.sendHtmlEmail(user.getEmail(), user.getHoTen(), subject, html)) {
            return false;
        }
        items.forEach(item -> item.setDaGuiNhacBoQuen(true));
        return true;
    }
}
