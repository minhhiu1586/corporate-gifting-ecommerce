package vn.quatangviet.backend.service.payment;

import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Set;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.util.HtmlUtils;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;
import vn.quatangviet.backend.repository.order.PhanBoGiaoHangRepository;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;

@Component
public class GreetingEmailListener {
    private final PhanBoGiaoHangRepository allocations;
    private final MaQrLoiChucRepository codes;
    private final BrevoEmailService mail;
    private final String base;

    public GreetingEmailListener(PhanBoGiaoHangRepository allocations, MaQrLoiChucRepository codes,
            BrevoEmailService mail, @Value("${app.frontend.base-url:http://localhost:3000}") String base) {
        this.allocations = allocations;
        this.codes = codes;
        this.mail = mail;
        this.base = base.replaceAll("/+$", "");
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public void send(OrderPaid event) {
        if (!base.startsWith("https://")) return;
        var links = new LinkedHashMap<Long, String>();
        for (var code : codes.findByDonHang_MaDonHang(event.orderId())) {
            if (Boolean.TRUE.equals(code.getDaKichHoat()) && code.getDonHang().getTrangThai() != TrangThaiDon.CANCELLED) {
                links.put(code.getThietKeCaNhan().getMaThietKe(), base + "/greeting/" + code.getMaDuyNhat());
            }
        }
        if (links.isEmpty()) return;
        var recipients = new LinkedHashMap<String, Set<String>>();
        for (var row : allocations.findForOrder(event.orderId())) {
            String address = row.getDiemGiao().getEmailNhanThiep();
            var design = row.getDongDon().getThietKeCaNhan();
            if (address == null || design == null) continue;
            String link = links.get(design.getMaThietKe());
            if (link != null) recipients.computeIfAbsent(address, k -> new LinkedHashSet<>()).add(link);
        }
        recipients.forEach((address, urls) -> deliver(event.orderId(), address, urls));
    }

    private void deliver(Long orderId, String address, Set<String> urls) {
        var body = new StringBuilder("<p>Bạn có lời chúc từ người gửi quà.</p>");
        for (String url : urls) {
            body.append("<p><a href='").append(HtmlUtils.htmlEscape(url)).append("'>Mở thiệp</a></p>");
        }
        if (!mail.sendHtmlEmail(address, "Người nhận quà", "Bạn có thiệp từ Quà Tặng Việt", body.toString())) {
            LoggerFactory.getLogger(getClass()).warn("Chưa gửi được thiệp của đơn {}", orderId);
        }
    }
}
