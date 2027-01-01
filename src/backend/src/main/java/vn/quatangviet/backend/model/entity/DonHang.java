package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;

@Entity
@Table(name = "don_hang", indexes = {
    @Index(name = "idx_don_hang_nguoi_dung", columnList = "ma_nguoi_dung"),
    @Index(name = "idx_don_hang_trang_thai", columnList = "trang_thai"),
    @Index(name = "idx_don_hang_ngay_tao", columnList = "ngay_tao")
})
public class DonHang {

    public static final Duration THOI_GIAN_GIU_HANG = Duration.ofMinutes(15);

    @Column(name = "email_hoa_don", length = 254)
    private String emailHoaDon;

    public String getEmailHoaDon() { return emailHoaDon; }
    public void setEmailHoaDon(String value) { emailHoaDon = value; }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_don_hang")
    private Long maDonHang;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_nguoi_dung", nullable = false)
    private NguoiDung nguoiDung;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_voucher")
    private MaGiamGia maGiamGia;

    @Column(name = "so_don_hang", nullable = false, unique = true, length = 30)
    private String soDonHang;

    @Column(name = "tam_tinh", nullable = false, precision = 12, scale = 2)
    private BigDecimal tamTinh = BigDecimal.ZERO;

    @Column(name = "giam_theo_so_luong", nullable = false, precision = 12, scale = 2)
    private BigDecimal giamTheoSoLuong = BigDecimal.ZERO;

    @Column(name = "giam_voucher", nullable = false, precision = 12, scale = 2)
    private BigDecimal giamVoucher = BigDecimal.ZERO;

    @Column(name = "tong_phu_phi_premium", nullable = false, precision = 12, scale = 2)
    private BigDecimal tongPhuPhiPremium = BigDecimal.ZERO;

    @Column(name = "mien_phi_premium", nullable = false)
    private Boolean mienPhiPremium = false;

    @Column(name = "tong_phi_ship", nullable = false, precision = 12, scale = 2)
    private BigDecimal tongPhiShip = BigDecimal.ZERO;

    @Column(name = "tong_thanh_toan", nullable = false, precision = 12, scale = 2)
    private BigDecimal tongThanhToan = BigDecimal.ZERO;

    @Column(name = "xuat_hoa_don_vat", nullable = false)
    private Boolean xuatHoaDonVat = false;

    @Column(name = "ten_cong_ty_vat", length = 150)
    private String tenCongTyVat;

    @Column(name = "ma_so_thue_vat", length = 20)
    private String maSoThueVat;

    @Column(name = "hoa_don_pdf_url", length = 255)
    private String hoaDonPdfUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "trang_thai", nullable = false, length = 20)
    private TrangThaiDon trangThai = TrangThaiDon.PENDING;

    @Column(name = "ly_do_huy", length = 255)
    private String lyDoHuy;

    @Column(name = "thoi_diem_huy")
    private LocalDateTime thoiDiemHuy;

    @Column(name = "huy_tu_dong", nullable = false, columnDefinition = "BOOLEAN DEFAULT FALSE")
    private boolean huyTuDong;

    @Column(name = "nguon_utm", length = 80)
    private String nguonUtm;

    @Column(name = "ngay_tao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();

    public LocalDateTime hanThanhToan() {
        return ngayTao.plus(THOI_GIAN_GIU_HANG);
    }

    public Long getMaDonHang() { return maDonHang; }
    public void setMaDonHang(Long maDonHang) { this.maDonHang = maDonHang; }
    public NguoiDung getNguoiDung() { return nguoiDung; }
    public void setNguoiDung(NguoiDung nguoiDung) { this.nguoiDung = nguoiDung; }
    public MaGiamGia getMaGiamGia() { return maGiamGia; }
    public void setMaGiamGia(MaGiamGia maGiamGia) { this.maGiamGia = maGiamGia; }
    public String getSoDonHang() { return soDonHang; }
    public void setSoDonHang(String soDonHang) { this.soDonHang = soDonHang; }
    public BigDecimal getTamTinh() { return tamTinh; }
    public void setTamTinh(BigDecimal tamTinh) { this.tamTinh = tamTinh; }
    public BigDecimal getGiamTheoSoLuong() { return giamTheoSoLuong; }
    public void setGiamTheoSoLuong(BigDecimal giamTheoSoLuong) { this.giamTheoSoLuong = giamTheoSoLuong; }
    public BigDecimal getGiamVoucher() { return giamVoucher; }
    public void setGiamVoucher(BigDecimal giamVoucher) { this.giamVoucher = giamVoucher; }
    public BigDecimal getTongPhuPhiPremium() { return tongPhuPhiPremium; }
    public void setTongPhuPhiPremium(BigDecimal tongPhuPhiPremium) { this.tongPhuPhiPremium = tongPhuPhiPremium; }
    public Boolean getMienPhiPremium() { return mienPhiPremium; }
    public void setMienPhiPremium(Boolean mienPhiPremium) { this.mienPhiPremium = mienPhiPremium; }
    public BigDecimal getTongPhiShip() { return tongPhiShip; }
    public void setTongPhiShip(BigDecimal tongPhiShip) { this.tongPhiShip = tongPhiShip; }
    public BigDecimal getTongThanhToan() { return tongThanhToan; }
    public void setTongThanhToan(BigDecimal tongThanhToan) { this.tongThanhToan = tongThanhToan; }
    public Boolean getXuatHoaDonVat() { return xuatHoaDonVat; }
    public void setXuatHoaDonVat(Boolean xuatHoaDonVat) { this.xuatHoaDonVat = xuatHoaDonVat; }
    public String getTenCongTyVat() { return tenCongTyVat; }
    public void setTenCongTyVat(String tenCongTyVat) { this.tenCongTyVat = tenCongTyVat; }
    public String getMaSoThueVat() { return maSoThueVat; }
    public void setMaSoThueVat(String maSoThueVat) { this.maSoThueVat = maSoThueVat; }
    public String getHoaDonPdfUrl() { return hoaDonPdfUrl; }
    public void setHoaDonPdfUrl(String hoaDonPdfUrl) { this.hoaDonPdfUrl = hoaDonPdfUrl; }
    public TrangThaiDon getTrangThai() { return trangThai; }
    public void setTrangThai(TrangThaiDon trangThai) { this.trangThai = trangThai; }
    public String getLyDoHuy() { return lyDoHuy; }
    public void setLyDoHuy(String lyDoHuy) { this.lyDoHuy = lyDoHuy; }
    public LocalDateTime getThoiDiemHuy() { return thoiDiemHuy; }
    public void setThoiDiemHuy(LocalDateTime thoiDiemHuy) { this.thoiDiemHuy = thoiDiemHuy; }
    public boolean isHuyTuDong() { return huyTuDong; }
    public void setHuyTuDong(boolean huyTuDong) { this.huyTuDong = huyTuDong; }
    public String getNguonUtm() { return nguonUtm; }
    public void setNguonUtm(String nguonUtm) { this.nguonUtm = nguonUtm; }
    public LocalDateTime getNgayTao() { return ngayTao; }
    public void setNgayTao(LocalDateTime ngayTao) { this.ngayTao = ngayTao; }
}
