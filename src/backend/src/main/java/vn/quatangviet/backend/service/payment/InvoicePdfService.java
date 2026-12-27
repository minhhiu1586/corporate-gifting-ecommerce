package vn.quatangviet.backend.service.payment;

import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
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
import vn.quatangviet.backend.service.order.OrderService;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
public class InvoicePdfService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final OrderService orderService;
    private final ChiTietDonRepository orderItems;
    private final DiemGiaoHangRepository shipments;
    private final ThanhToanRepository payments;

    public InvoicePdfService(
            OrderService orderService,
            ChiTietDonRepository orderItems,
            DiemGiaoHangRepository shipments,
            ThanhToanRepository payments) {
        this.orderService = orderService;
        this.orderItems = orderItems;
        this.shipments = shipments;
        this.payments = payments;
    }

    @Transactional(readOnly = true)
    public byte[] generateInvoicePdf(Long userId, String orderCode) {
        DonHang order = orderService.loadOwnedOrder(userId, orderCode);
        if (order.getTrangThai() == TrangThaiDon.PENDING || order.getTrangThai() == TrangThaiDon.CANCELLED) {
            throw new AppException(ErrorCode.INVOICE_NOT_AVAILABLE);
        }
        return generateInvoicePdfForOrder(order);
    }

    @Transactional(readOnly = true)
    public byte[] generateInvoicePdfForOrder(DonHang order) {
        List<ChiTietDon> items = orderItems.findByDonHang_MaDonHangOrderByMaDongDonAsc(order.getMaDonHang());
        List<DiemGiaoHang> shipList = shipments.findByDonHang_MaDonHangOrderByMaDiemGiaoAsc(order.getMaDonHang());
        ThanhToan payment = payments.findFirstByDonHang_MaDonHangOrderByNgayTaoDesc(order.getMaDonHang())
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

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16);
            Font headingFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11);
            Font normalFont = FontFactory.getFont(FontFactory.HELVETICA, 10);

            Paragraph title = new Paragraph("QUA TANG VIET - HOA DON DIEN TU", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            title.setSpacingAfter(12f);
            doc.add(title);

            doc.add(new Paragraph("Ma don hang: " + order.getSoDonHang(), headingFont));
            doc.add(new Paragraph("Ngay tao: " + order.getNgayTao().format(DATE_FMT), normalFont));
            doc.add(new Paragraph("Trang thai: " + order.getTrangThai().name(), normalFont));
            if (payment != null && payment.getMaXacThucPdf() != null) {
                doc.add(new Paragraph("Ma xac thuc hoa don: " + payment.getMaXacThucPdf(), headingFont));
            }
            if (Boolean.TRUE.equals(order.getXuatHoaDonVat())) {
                doc.add(new Paragraph("Cong ty VAT: " + order.getTenCongTyVat(), normalFont));
                doc.add(new Paragraph("Ma so thue: " + order.getMaSoThueVat(), normalFont));
            }
            doc.add(new Paragraph(" ", normalFont));

            PdfPTable table = new PdfPTable(5);
            table.setWidthPercentage(100);
            addHeaderCell(table, "San pham", headingFont);
            addHeaderCell(table, "SL", headingFont);
            addHeaderCell(table, "Don gia", headingFont);
            addHeaderCell(table, "Giam (%)", headingFont);
            addHeaderCell(table, "Thanh tien", headingFont);

            for (ChiTietDon item : items) {
                table.addCell(new Phrase(item.getTenHopQuaLucDat(), normalFont));
                table.addCell(new Phrase(String.valueOf(item.getSoLuong()), normalFont));
                table.addCell(new Phrase(formatVnd(item.getDonGia()), normalFont));
                table.addCell(new Phrase(item.getPhanTramGiam().stripTrailingZeros().toPlainString() + "%", normalFont));
                table.addCell(new Phrase(formatVnd(item.getThanhTien()), normalFont));
            }
            doc.add(table);
            doc.add(new Paragraph(" ", normalFont));

            doc.add(new Paragraph("Tam tinh: " + formatVnd(order.getTamTinh()), normalFont));
            doc.add(new Paragraph("Giam theo so luong: -" + formatVnd(order.getGiamTheoSoLuong()), normalFont));
            doc.add(new Paragraph("Giam voucher: -" + formatVnd(order.getGiamVoucher()), normalFont));
            doc.add(new Paragraph("Phu phi Premium: " + formatVnd(order.getTongPhuPhiPremium()), normalFont));
            doc.add(new Paragraph("Tong phi van chuyen (" + shipList.size() + " diem giao): "
                    + formatVnd(order.getTongPhiShip()), normalFont));
            doc.add(new Paragraph("TONG THANH TOAN: " + formatVnd(order.getTongThanhToan()), headingFont));

            doc.close();
            return out.toByteArray();
        } catch (DocumentException ex) {
            throw new IllegalStateException("Failed to render invoice PDF", ex);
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
