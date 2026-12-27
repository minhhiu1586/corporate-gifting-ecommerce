package vn.quatangviet.backend.service.payment;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.ChiTietDon;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.ThanhToan;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.order.ChiTietDonRepository;
import vn.quatangviet.backend.repository.order.DiemGiaoHangRepository;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.service.order.OrderService;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InvoicePdfServiceTest {

    @Mock private OrderService orderService;
    @Mock private ChiTietDonRepository orderItems;
    @Mock private DiemGiaoHangRepository shipments;
    @Mock private ThanhToanRepository payments;

    private InvoicePdfService invoicePdfService;

    @BeforeEach
    void setUp() {
        invoicePdfService = new InvoicePdfService(orderService, orderItems, shipments, payments);
    }

    @Test
    void generateInvoicePdf_paidOrder_returnsValidPdfBytes() {
        DonHang order = new DonHang();
        order.setMaDonHang(1L);
        order.setSoDonHang("QTV-20261228-9999");
        order.setTrangThai(TrangThaiDon.PAID);
        order.setTamTinh(new BigDecimal("850000"));
        order.setTongThanhToan(new BigDecimal("875000"));

        ChiTietDon item = new ChiTietDon();
        item.setTenHopQuaLucDat("Hop Qua Tet An Khang");
        item.setSoLuong(1);
        item.setDonGia(new BigDecimal("850000"));
        item.setPhanTramGiam(BigDecimal.ZERO);
        item.setThanhTien(new BigDecimal("850000"));

        ThanhToan payment = new ThanhToan();
        payment.setMaXacThucPdf("INV-VERIFY1234");

        when(orderService.loadOwnedOrder(1L, "QTV-20261228-9999")).thenReturn(order);
        when(orderItems.findByDonHang_MaDonHangOrderByMaDongDonAsc(1L)).thenReturn(List.of(item));
        when(shipments.findByDonHang_MaDonHangOrderByMaDiemGiaoAsc(1L)).thenReturn(List.of());
        when(payments.findFirstByDonHang_MaDonHangOrderByNgayTaoDesc(1L)).thenReturn(Optional.of(payment));

        byte[] pdf = invoicePdfService.generateInvoicePdf(1L, "QTV-20261228-9999");

        assertTrue(pdf.length > 500);
        assertEquals("%PDF-", new String(pdf, 0, 5, StandardCharsets.US_ASCII));
    }

    @Test
    void generateInvoicePdf_pendingOrder_throwsBadRequest() {
        DonHang order = new DonHang();
        order.setSoDonHang("QTV-20261228-8888");
        order.setTrangThai(TrangThaiDon.PENDING);

        when(orderService.loadOwnedOrder(1L, "QTV-20261228-8888")).thenReturn(order);

        AppException ex = assertThrows(AppException.class,
                () -> invoicePdfService.generateInvoicePdf(1L, "QTV-20261228-8888"));
        assertEquals(ErrorCode.INVOICE_NOT_AVAILABLE, ex.getErrorCode());
    }
}
