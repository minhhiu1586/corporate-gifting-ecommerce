package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "diem_giao_hang", indexes = {
    @Index(name = "idx_diem_giao_don_hang", columnList = "ma_don_hang"),
    @Index(name = "idx_diem_giao_tinh_thanh", columnList = "tinh_thanh")
})
public class DiemGiaoHang {

    @Column(name = "email_nhan_thiep", length = 254)
    private String emailNhanThiep;

    public String getEmailNhanThiep() { return emailNhanThiep; }
    public void setEmailNhanThiep(String value) { emailNhanThiep = value; }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_diem_giao")
    private Long maDiemGiao;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_don_hang", nullable = false)
    private DonHang donHang;

    @Column(name = "ten_nguoi_nhan", nullable = false, length = 100)
    private String tenNguoiNhan;

    @Column(name = "sdt_nguoi_nhan", nullable = false, length = 15)
    private String sdtNguoiNhan;

    @Column(name = "dia_chi_chi_tiet", nullable = false, length = 255)
    private String diaChiChiTiet;

    @Column(name = "phuong_xa", length = 80)
    private String phuongXa;

    @Column(name = "quan_huyen", length = 80)
    private String quanHuyen;

    @Column(name = "tinh_thanh", nullable = false, length = 80)
    private String tinhThanh;

    @Column(name = "vi_do", precision = 9, scale = 6)
    private BigDecimal viDo;

    @Column(name = "kinh_do", precision = 9, scale = 6)
    private BigDecimal kinhDo;

    @Column(name = "khoang_cach_km", precision = 8, scale = 2)
    private BigDecimal khoangCachKm;

    @Column(name = "so_hop_giao", nullable = false)
    private Integer soHopGiao;

    @Column(name = "phi_van_chuyen", nullable = false, precision = 12, scale = 2)
    private BigDecimal phiVanChuyen = BigDecimal.ZERO;

    @Column(name = "ma_van_don", length = 50)
    private String maVanDon;

    @Column(name = "trang_thai_giao", nullable = false, length = 20)
    private String trangThaiGiao = "PENDING";

    public Long getMaDiemGiao() { return maDiemGiao; }
    public void setMaDiemGiao(Long maDiemGiao) { this.maDiemGiao = maDiemGiao; }
    public DonHang getDonHang() { return donHang; }
    public void setDonHang(DonHang donHang) { this.donHang = donHang; }
    public String getTenNguoiNhan() { return tenNguoiNhan; }
    public void setTenNguoiNhan(String tenNguoiNhan) { this.tenNguoiNhan = tenNguoiNhan; }
    public String getSdtNguoiNhan() { return sdtNguoiNhan; }
    public void setSdtNguoiNhan(String sdtNguoiNhan) { this.sdtNguoiNhan = sdtNguoiNhan; }
    public String getDiaChiChiTiet() { return diaChiChiTiet; }
    public void setDiaChiChiTiet(String diaChiChiTiet) { this.diaChiChiTiet = diaChiChiTiet; }
    public String getPhuongXa() { return phuongXa; }
    public void setPhuongXa(String phuongXa) { this.phuongXa = phuongXa; }
    public String getQuanHuyen() { return quanHuyen; }
    public void setQuanHuyen(String quanHuyen) { this.quanHuyen = quanHuyen; }
    public String getTinhThanh() { return tinhThanh; }
    public void setTinhThanh(String tinhThanh) { this.tinhThanh = tinhThanh; }
    public BigDecimal getViDo() { return viDo; }
    public void setViDo(BigDecimal viDo) { this.viDo = viDo; }
    public BigDecimal getKinhDo() { return kinhDo; }
    public void setKinhDo(BigDecimal kinhDo) { this.kinhDo = kinhDo; }
    public BigDecimal getKhoangCachKm() { return khoangCachKm; }
    public void setKhoangCachKm(BigDecimal khoangCachKm) { this.khoangCachKm = khoangCachKm; }
    public Integer getSoHopGiao() { return soHopGiao; }
    public void setSoHopGiao(Integer soHopGiao) { this.soHopGiao = soHopGiao; }
    public BigDecimal getPhiVanChuyen() { return phiVanChuyen; }
    public void setPhiVanChuyen(BigDecimal phiVanChuyen) { this.phiVanChuyen = phiVanChuyen; }
    public String getMaVanDon() { return maVanDon; }
    public void setMaVanDon(String maVanDon) { this.maVanDon = maVanDon; }
    public String getTrangThaiGiao() { return trangThaiGiao; }
    public void setTrangThaiGiao(String trangThaiGiao) { this.trangThaiGiao = trangThaiGiao; }
}
