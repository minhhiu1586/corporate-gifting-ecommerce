package vn.quatangviet.backend.service.payment;

import java.util.List;
import org.junit.jupiter.api.Test;
import vn.quatangviet.backend.model.entity.*;
import vn.quatangviet.backend.repository.design.MaQrLoiChucRepository;
import vn.quatangviet.backend.repository.order.PhanBoGiaoHangRepository;
import vn.quatangviet.backend.service.marketing.BrevoEmailService;
import static org.mockito.Mockito.*;

class GreetingEmailListenerTest {
    @Test
    void onlySendsLinksAllocatedToEachRecipient() {
        var allocations = mock(PhanBoGiaoHangRepository.class);
        var codes = mock(MaQrLoiChucRepository.class);
        var mail = mock(BrevoEmailService.class);
        var order = mock(DonHang.class);
        when(order.getTrangThai()).thenReturn(TrangThaiDon.PAID);
        var first = card(order, 1L, "first");
        var second = card(order, 2L, "second");
        when(codes.findByDonHang_MaDonHang(7L)).thenReturn(List.of(first, second));
        var a = line(first, "a@example.org");
        var b = line(second, "b@example.org");
        var blank = line(first, null);
        when(allocations.findForOrder(7L)).thenReturn(List.of(a, a, b, blank));
        new GreetingEmailListener(allocations, codes, mail, "http://localhost:3000").send(new OrderPaid(7L));
        verifyNoInteractions(mail);
        new GreetingEmailListener(allocations, codes, mail, "https://shop.example").send(new OrderPaid(7L));
        verify(mail).sendHtmlEmail(eq("a@example.org"), anyString(), anyString(),
                argThat(body -> body.contains("/first") && !body.contains("/second")));
        verify(mail).sendHtmlEmail(eq("b@example.org"), anyString(), anyString(),
                argThat(body -> body.contains("/second") && !body.contains("/first")));
        verifyNoMoreInteractions(mail);
    }

    private MaQrLoiChuc card(DonHang order, Long id, String code) {
        var qr = mock(MaQrLoiChuc.class, RETURNS_DEEP_STUBS);
        when(qr.getThietKeCaNhan().getMaThietKe()).thenReturn(id);
        when(qr.getDonHang()).thenReturn(order);
        when(qr.getDaKichHoat()).thenReturn(true);
        when(qr.getMaDuyNhat()).thenReturn(code);
        return qr;
    }

    private PhanBoGiaoHang line(MaQrLoiChuc card, String email) {
        var row = mock(PhanBoGiaoHang.class, RETURNS_DEEP_STUBS);
        var design = card.getThietKeCaNhan();
        when(row.getDongDon().getThietKeCaNhan()).thenReturn(design);
        when(row.getDiemGiao().getEmailNhanThiep()).thenReturn(email);
        return row;
    }
}
