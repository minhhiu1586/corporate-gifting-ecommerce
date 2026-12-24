package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "chi_tiet_don", indexes = {
    @Index(name = "idx_chi_tiet_don_hang", columnList = "ma_don_hang")
})
public class ChiTietDon {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_dong_don")
    private Long maDongDon;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_don_hang", nullable = false)
    private DonHang donHang;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_hop_qua", nullable = false)
    private HopQua hopQua;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_thiet_ke")
    private ThietKeCaNhan thietKeCaNhan;

    @Column(name = "ten_hop_qua_luc_dat", nullable = false, length = 150)
    private String tenHopQuaLucDat;

    @Column(name = "so_luong", nullable = false)
    private Integer soLuong;

    @Column(name = "don_gia", nullable = false, precision = 12, scale = 2)
    private BigDecimal donGia;

    @Column(name = "phan_tram_giam_b2b", nullable = false, precision = 5, scale = 2)
    private BigDecimal phanTramGiamB2B = BigDecimal.ZERO;

    @Column(name = "phu_phi_premium", nullable = false, precision = 12, scale = 2)
    private BigDecimal phuPhiPremium = BigDecimal.ZERO;

    @Column(name = "thanh_tien", nullable = false, precision = 12, scale = 2)
    private BigDecimal thanhTien;

    public Long getMaDongDon() { return maDongDon; }
    public void setMaDongDon(Long maDongDon) { this.maDongDon = maDongDon; }
    public DonHang getDonHang() { return donHang; }
    public void setDonHang(DonHang donHang) { this.donHang = donHang; }
    public HopQua getHopQua() { return hopQua; }
    public void setHopQua(HopQua hopQua) { this.hopQua = hopQua; }
    public ThietKeCaNhan getThietKeCaNhan() { return thietKeCaNhan; }
    public void setThietKeCaNhan(ThietKeCaNhan thietKeCaNhan) { this.thietKeCaNhan = thietKeCaNhan; }
    public String getTenHopQuaLucDat() { return tenHopQuaLucDat; }
    public void setTenHopQuaLucDat(String tenHopQuaLucDat) { this.tenHopQuaLucDat = tenHopQuaLucDat; }
    public Integer getSoLuong() { return soLuong; }
    public void setSoLuong(Integer soLuong) { this.soLuong = soLuong; }
    public BigDecimal getDonGia() { return donGia; }
    public void setDonGia(BigDecimal donGia) { this.donGia = donGia; }
    public BigDecimal getPhanTramGiamB2B() { return phanTramGiamB2B; }
    public void setPhanTramGiamB2B(BigDecimal phanTramGiamB2B) { this.phanTramGiamB2B = phanTramGiamB2B; }
    public BigDecimal getPhuPhiPremium() { return phuPhiPremium; }
    public void setPhuPhiPremium(BigDecimal phuPhiPremium) { this.phuPhiPremium = phuPhiPremium; }
    public BigDecimal getThanhTien() { return thanhTien; }
    public void setThanhTien(BigDecimal thanhTien) { this.thanhTien = thanhTien; }
}
