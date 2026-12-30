package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "thanh_toan", indexes = {
    @Index(name = "idx_thanh_toan_don_hang", columnList = "ma_don_hang")
})
public class ThanhToan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_thanh_toan")
    private Long maThanhToan;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_don_hang", nullable = false)
    private DonHang donHang;

    @Column(name = "cong_thanh_toan", nullable = false, length = 20)
    private String congThanhToan = "PAYOS";

    @Column(name = "ma_giao_dich", nullable = false, unique = true, length = 80)
    private String maGiaoDich;

    @Column(name = "so_tien", nullable = false, precision = 12, scale = 2)
    private BigDecimal soTien;

    @Column(name = "don_vi_tien_te", nullable = false, length = 10)
    private String donViTienTe = "VND";

    @Column(name = "ma_viet_qr", columnDefinition = "TEXT")
    private String maVietQr;

    @Column(name = "checkout_url", length = 1024)
    private String checkoutUrl;

    @Column(name = "trang_thai", nullable = false, length = 20)
    private String trangThai = "PENDING";

    @Column(name = "chu_ky_hmac_hop_le", nullable = false)
    private Boolean chuKyHmacHopLe = false;

    @Column(name = "ma_xac_thuc_pdf", length = 40)
    private String maXacThucPdf;

    @Column(name = "du_lieu_phan_hoi", columnDefinition = "JSON")
    private String duLieuPhanHoi;

    @Column(name = "thoi_diem_thanh_toan")
    private LocalDateTime thoiDiemThanhToan;

    @Column(name = "ngay_tao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();

    public Long getMaThanhToan() { return maThanhToan; }
    public void setMaThanhToan(Long maThanhToan) { this.maThanhToan = maThanhToan; }
    public DonHang getDonHang() { return donHang; }
    public void setDonHang(DonHang donHang) { this.donHang = donHang; }
    public String getCongThanhToan() { return congThanhToan; }
    public void setCongThanhToan(String congThanhToan) { this.congThanhToan = congThanhToan; }
    public String getMaGiaoDich() { return maGiaoDich; }
    public void setMaGiaoDich(String maGiaoDich) { this.maGiaoDich = maGiaoDich; }
    public BigDecimal getSoTien() { return soTien; }
    public void setSoTien(BigDecimal soTien) { this.soTien = soTien; }
    public String getDonViTienTe() { return donViTienTe; }
    public void setDonViTienTe(String donViTienTe) { this.donViTienTe = donViTienTe; }
    public String getMaVietQr() { return maVietQr; }
    public void setMaVietQr(String maVietQr) { this.maVietQr = maVietQr; }
    public String getCheckoutUrl() { return checkoutUrl; }
    public void setCheckoutUrl(String checkoutUrl) { this.checkoutUrl = checkoutUrl; }
    public String getTrangThai() { return trangThai; }
    public void setTrangThai(String trangThai) { this.trangThai = trangThai; }
    public Boolean getChuKyHmacHopLe() { return chuKyHmacHopLe; }
    public void setChuKyHmacHopLe(Boolean chuKyHmacHopLe) { this.chuKyHmacHopLe = chuKyHmacHopLe; }
    public String getMaXacThucPdf() { return maXacThucPdf; }
    public void setMaXacThucPdf(String maXacThucPdf) { this.maXacThucPdf = maXacThucPdf; }
    public String getDuLieuPhanHoi() { return duLieuPhanHoi; }
    public void setDuLieuPhanHoi(String duLieuPhanHoi) { this.duLieuPhanHoi = duLieuPhanHoi; }
    public LocalDateTime getThoiDiemThanhToan() { return thoiDiemThanhToan; }
    public void setThoiDiemThanhToan(LocalDateTime thoiDiemThanhToan) { this.thoiDiemThanhToan = thoiDiemThanhToan; }
    public LocalDateTime getNgayTao() { return ngayTao; }
    public void setNgayTao(LocalDateTime ngayTao) { this.ngayTao = ngayTao; }
}
