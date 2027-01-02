package vn.quatangviet.backend.service.payment;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.order.DonHangRepository;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;

@Component
public class InvoiceEmailListener {

    private static final Logger log = LoggerFactory.getLogger(InvoiceEmailListener.class);
    private final DonHangRepository orders;
    private final InvoicePdfService invoices;
    private final BrevoEmailService email;

    public InvoiceEmailListener(DonHangRepository orders, InvoicePdfService invoices, BrevoEmailService email) {
        this.orders = orders;
        this.invoices = invoices;
        this.email = email;
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public void sendInvoice(OrderPaid event) {
        DonHang order = orders.findById(event.orderId()).orElseThrow();
        if (order.getTrangThai() == TrangThaiDon.CANCELLED) {
            return;
        }

        byte[] pdf = invoices.generateInvoicePdfForOrder(order);
        String recipient = order.getEmailHoaDon() == null ? order.getNguoiDung().getEmail() : order.getEmailHoaDon();
        boolean sent = email.sendInvoiceEmail(recipient, order.getNguoiDung().getHoTen(),
                order.getSoDonHang(), pdf);
        if (!sent) {
            log.warn("Chưa gửi được hóa đơn cho đơn {}", order.getSoDonHang());
        }
    }
}
