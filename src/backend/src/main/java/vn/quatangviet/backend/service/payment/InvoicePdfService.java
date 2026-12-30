package vn.quatangviet.backend.service.payment;

import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.entity.ChiTietDon;
import vn.quatangviet.backend.model.entity.DiemGiaoHang;
import vn.quatangviet.backend.model.entity.DonHang;
import vn.quatangviet.backend.model.entity.ThanhToan;
import vn.quatangviet.backend.model.entity.TrangThaiDon;
import vn.quatangviet.backend.repository.order.ChiTietDonRepository;
import vn.quatangviet.backend.repository.order.DiemGiaoHangRepository;
import vn.quatangviet.backend.repository.order.ThanhToanRepository;
import vn.quatangviet.backend.service.order.OrderAccessService;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
public class InvoicePdfService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final String REGULAR_FONT_PATH = "fonts/BeVietnamPro-Regular.ttf";
    private static final String BOLD_FONT_PATH = "fonts/BeVietnamPro-Bold.ttf";

    private final OrderAccessService orderAccess;
    private final ChiTietDonRepository orderItems;
    private final DiemGiaoHangRepository shipments;
    private final ThanhToanRepository payments;

    public InvoicePdfService(
            OrderAccessService orderAccess,
            ChiTietDonRepository orderItems,
            DiemGiaoHangRepository shipments,
            ThanhToanRepository payments) {
        this.orderAccess = orderAccess;
        this.orderItems = orderItems;
        this.shipments = shipments;
        this.payments = payments;
    }

    @Transactional(readOnly = true)
    public byte[] generateInvoicePdf(Long userId, String orderCode) {
        DonHang order = orderAccess.loadOwnedOrder(userId, orderCode);
        if (order.getTrangThai() == TrangThaiDon.CANCELLED) {
            throw new AppException(ErrorCode.INVOICE_NOT_AVAILABLE, "Không thể xuất hóa đơn cho đơn đã hủy");
        }
        if (order.getTrangThai() == TrangThaiDon.PENDING) {
            throw new AppException(ErrorCode.INVOICE_NOT_AVAILABLE);
        }
        return generateInvoicePdfForOrder(order);
    }

    @Transactional(readOnly = true)
    public byte[] generateInvoicePdfForOrder(DonHang order) {
        List<ChiTietDon> items = orderItems.findByDonHang_MaDonHangOrderByMaDongDonAsc(order.getMaDonHang());
        List<DiemGiaoHang> shipList = shipments.findByDonHang_MaDonHangOrderByMaDiemGiaoAsc(order.getMaDonHang());
        ThanhToan payment = payments.findFirstByDonHang_MaDonHangAndTrangThaiOrderByNgayTaoDesc(order.getMaDonHang(), "PAID")
                .orElse(null);

        return renderPdf(order, items, shipList, payment);
    }

    private byte[] renderPdf(
            DonHang order,
            List<ChiTietDon> items,
            List<DiemGiaoHang> shipList,
            ThanhToan payment) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document doc = new Document();
        try {
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font titleFont = loadVietnameseFont(BOLD_FONT_PATH, 16, FontFactory.HELVETICA_BOLD);
            Font headingFont = loadVietnameseFont(BOLD_FONT_PATH, 11, FontFactory.HELVETICA_BOLD);
            Font normalFont = loadVietnameseFont(REGULAR_FONT_PATH, 10, FontFactory.HELVETICA);

            Paragraph title = new Paragraph("QUÀ TẶNG VIỆT - HÓA ĐƠN ĐIỆN TỬ", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            title.setSpacingAfter(12f);
            doc.add(title);

            doc.add(new Paragraph("Mã đơn hàng: " + order.getSoDonHang(), headingFont));
            doc.add(new Paragraph("Ngày tạo: " + order.getNgayTao().format(DATE_FMT), normalFont));
            doc.add(new Paragraph("Trạng thái: " + order.getTrangThai().name(), normalFont));
            if (payment != null && payment.getMaXacThucPdf() != null) {
                doc.add(new Paragraph("Mã xác thực hóa đơn: " + payment.getMaXacThucPdf(), headingFont));
            }
            if (Boolean.TRUE.equals(order.getXuatHoaDonVat())) {
                doc.add(new Paragraph("Công ty xuất VAT: " + order.getTenCongTyVat(), normalFont));
                doc.add(new Paragraph("Mã số thuế: " + order.getMaSoThueVat(), normalFont));
            }
            doc.add(new Paragraph(" ", normalFont));

            PdfPTable table = new PdfPTable(5);
            table.setWidthPercentage(100);
            addHeaderCell(table, "Sản phẩm", headingFont);
            addHeaderCell(table, "SL", headingFont);
            addHeaderCell(table, "Đơn giá", headingFont);
            addHeaderCell(table, "Giảm (%)", headingFont);
            addHeaderCell(table, "Thành tiền", headingFont);

            for (ChiTietDon item : items) {
                table.addCell(new Phrase(item.getTenHopQuaLucDat(), normalFont));
                table.addCell(new Phrase(String.valueOf(item.getSoLuong()), normalFont));
                table.addCell(new Phrase(formatVnd(item.getDonGia()), normalFont));
                table.addCell(new Phrase(item.getPhanTramGiam().stripTrailingZeros().toPlainString() + "%", normalFont));
                table.addCell(new Phrase(formatVnd(item.getThanhTien()), normalFont));
            }
            doc.add(table);
            doc.add(new Paragraph(" ", normalFont));

            doc.add(new Paragraph("Tạm tính: " + formatVnd(order.getTamTinh()), normalFont));
            doc.add(new Paragraph("Giảm theo số lượng: -" + formatVnd(order.getGiamTheoSoLuong()), normalFont));
            doc.add(new Paragraph("Giảm mã ưu đãi: -" + formatVnd(order.getGiamVoucher()), normalFont));
            doc.add(new Paragraph("Phụ phí Premium: " + formatVnd(order.getTongPhuPhiPremium()), normalFont));
            doc.add(new Paragraph("Tổng phí vận chuyển (" + shipList.size() + " điểm giao): "
                    + formatVnd(order.getTongPhiShip()), normalFont));
            doc.add(new Paragraph("TỔNG THANH TOÁN: " + formatVnd(order.getTongThanhToan()), headingFont));

            doc.close();
            return out.toByteArray();
        } catch (DocumentException ex) {
            throw new IllegalStateException("Failed to render invoice PDF", ex);
        }
    }

    private Font loadVietnameseFont(String resourcePath, float size, String fallbackFont) {
        try {
            ClassPathResource resource = new ClassPathResource(resourcePath);
            if (!resource.exists()) {
                return FontFactory.getFont(fallbackFont, size);
            }
            byte[] fontBytes;
            try (InputStream in = resource.getInputStream()) {
                fontBytes = in.readAllBytes();
            }
            BaseFont baseFont = BaseFont.createFont(
                    resourcePath,
                    BaseFont.IDENTITY_H,
                    BaseFont.EMBEDDED,
                    true,
                    fontBytes,
                    null
            );
            return new Font(baseFont, size);
        } catch (IOException | DocumentException ex) {
            return FontFactory.getFont(fallbackFont, size);
        }
    }

    private void addHeaderCell(PdfPTable table, String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setPadding(6f);
        table.addCell(cell);
    }

    private String formatVnd(BigDecimal amount) {
        NumberFormat fmt = NumberFormat.getNumberInstance(Locale.US);
        fmt.setMaximumFractionDigits(0);
        return fmt.format(amount == null ? BigDecimal.ZERO : amount) + " VND";
    }
}
