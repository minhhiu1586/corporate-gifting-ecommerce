package vn.quatangviet.backend.service.payment;

import com.lowagie.text.pdf.PdfReader;
import com.lowagie.text.pdf.parser.PdfTextExtractor;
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
import vn.quatangviet.backend.service.order.OrderAccessService;

import java.io.IOException;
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

    @Mock private OrderAccessService orderAccess;
    @Mock private ChiTietDonRepository orderItems;
    @Mock private DiemGiaoHangRepository shipments;
    @Mock private ThanhToanRepository payments;

    private InvoicePdfService invoicePdfService;

    @BeforeEach
    void setUp() {
        invoicePdfService = new InvoicePdfService(orderAccess, orderItems, shipments, payments);
    }

    @Test
    void generateInvoicePdf_paidOrder_printsSavedAmounts() throws IOException {
        DonHang order = new DonHang();
        order.setMaDonHang(1L);
        order.setSoDonHang("QTV-20261228-9999");
        order.setTrangThai(TrangThaiDon.PAID);
        order.setTamTinh(new BigDecimal("200001"));
        order.setGiamVoucher(new BigDecimal("20000"));
        order.setTongPhiShip(new BigDecimal("53625"));
        order.setTongThanhToan(new BigDecimal("233626.00"));

        ChiTietDon item = new ChiTietDon();
        item.setTenHopQuaLucDat("Hop Qua Tet An Khang");
        item.setSoLuong(1);
        item.setDonGia(order.getTamTinh());
        item.setPhanTramGiam(BigDecimal.ZERO);
        item.setThanhTien(order.getTamTinh());

        ThanhToan payment = new ThanhToan();
        payment.setMaXacThucPdf("INV-VERIFY1234");

        when(orderAccess.loadOwnedOrder(1L, "QTV-20261228-9999")).thenReturn(order);
        when(orderItems.findByDonHang_MaDonHangOrderByMaDongDonAsc(1L)).thenReturn(List.of(item));
        when(shipments.findByDonHang_MaDonHangOrderByMaDiemGiaoAsc(1L)).thenReturn(List.of());
        when(payments.findFirstByDonHang_MaDonHangAndTrangThaiOrderByNgayTaoDesc(1L, "PAID")).thenReturn(Optional.of(payment));

        byte[] pdf = invoicePdfService.generateInvoicePdf(1L, "QTV-20261228-9999");

        assertTrue(pdf.length > 500);
        assertEquals("%PDF-", new String(pdf, 0, 5, StandardCharsets.US_ASCII));
        try (var reader = new PdfReader(pdf)) {
            String text = new PdfTextExtractor(reader).getTextFromPage(1);
            assertTrue(text.contains("-20,000 VND"), text);
            assertTrue(text.contains("233,626 VND"), text);
        }
    }

    @Test
    void generateInvoicePdf_vietnameseUnicodeContent_embedsTrueTypeFont() {
        DonHang order = new DonHang();
        order.setMaDonHang(2L);
        order.setSoDonHang("QTV-20261228-7777");
        order.setTrangThai(TrangThaiDon.PAID);
        order.setXuatHoaDonVat(true);
        order.setTenCongTyVat("Công ty TNHH Quà Tặng Việt");
        order.setMaSoThueVat("0312345678");
        order.setTamTinh(new BigDecimal("1500000"));
        order.setTongThanhToan(new BigDecimal("1500000"));

        ChiTietDon item = new ChiTietDon();
        item.setTenHopQuaLucDat("Hộp Quà Tết Thịnh Vượng Đắc Lộc");
        item.setSoLuong(2);
        item.setDonGia(new BigDecimal("750000"));
        item.setPhanTramGiam(BigDecimal.ZERO);
        item.setThanhTien(new BigDecimal("1500000"));

        when(orderAccess.loadOwnedOrder(1L, "QTV-20261228-7777")).thenReturn(order);
        when(orderItems.findByDonHang_MaDonHangOrderByMaDongDonAsc(2L)).thenReturn(List.of(item));
        when(shipments.findByDonHang_MaDonHangOrderByMaDiemGiaoAsc(2L)).thenReturn(List.of());
        when(payments.findFirstByDonHang_MaDonHangAndTrangThaiOrderByNgayTaoDesc(2L, "PAID")).thenReturn(Optional.empty());

        byte[] pdf = invoicePdfService.generateInvoicePdf(1L, "QTV-20261228-7777");
        String rawPdf = new String(pdf, StandardCharsets.ISO_8859_1);

        assertTrue(pdf.length > 10000);
        assertTrue(rawPdf.contains("BeVietnamPro"));
    }

    @Test
    void cancelledInvoice_explainsCancellationEvenIfPreviouslyPaid() {
        var order = new DonHang();
        order.setTrangThai(TrangThaiDon.CANCELLED);
        when(orderAccess.loadOwnedOrder(1L, "QTV-01")).thenReturn(order);

        var error = assertThrows(AppException.class, () -> invoicePdfService.generateInvoicePdf(1L, "QTV-01"));

        assertEquals(ErrorCode.INVOICE_NOT_AVAILABLE, error.getErrorCode());
        assertEquals("Không thể xuất hóa đơn cho đơn đã hủy", error.getMessage());
    }

    @Test
    void generateInvoicePdf_pendingOrder_throwsBadRequest() {
        DonHang order = new DonHang();
        order.setSoDonHang("QTV-20261228-8888");
        order.setTrangThai(TrangThaiDon.PENDING);

        when(orderAccess.loadOwnedOrder(1L, "QTV-20261228-8888")).thenReturn(order);

        AppException ex = assertThrows(AppException.class,
                () -> invoicePdfService.generateInvoicePdf(1L, "QTV-20261228-8888"));
        assertEquals(ErrorCode.INVOICE_NOT_AVAILABLE, ex.getErrorCode());
    }
}
