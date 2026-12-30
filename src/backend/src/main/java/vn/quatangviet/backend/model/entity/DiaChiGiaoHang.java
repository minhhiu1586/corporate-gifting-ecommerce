package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.Check;

import java.math.BigDecimal;

@Entity
@Check(name = "chk_dia_chi_mac_dinh", constraints = "mac_dinh IS NULL OR mac_dinh = TRUE")
@Check(name = "chk_dia_chi_vi_do", constraints = "vi_do BETWEEN -90 AND 90")
@Check(name = "chk_dia_chi_kinh_do", constraints = "kinh_do BETWEEN -180 AND 180")
@Table(name = "dia_chi_giao_hang", uniqueConstraints = @UniqueConstraint(
        name = "uk_dia_chi_mac_dinh", columnNames = {"ma_nguoi_dung", "mac_dinh"}))
public class DiaChiGiaoHang {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_dia_chi")
    private Long maDiaChi;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ma_nguoi_dung", nullable = false, updatable = false)
    private NguoiDung nguoiDung;

    @Column(name = "ten_dia_chi", length = 40)
    private String tenDiaChi;

    @Column(name = "ten_nguoi_nhan", nullable = false, length = 100)
    private String tenNguoiNhan;

    @Column(name = "sdt_nguoi_nhan", nullable = false, length = 15)
    private String sdtNguoiNhan;

    @Column(name = "dia_chi_chi_tiet", nullable = false)
    private String diaChiChiTiet;

    @Column(name = "ma_tinh", nullable = false, length = 2)
    private String maTinh;

    @Column(name = "ma_phuong_xa", nullable = false, length = 5)
    private String maPhuongXa;

    @Column(name = "vi_do", nullable = false, precision = 9, scale = 6)
    private BigDecimal viDo;

    @Column(name = "kinh_do", nullable = false, precision = 9, scale = 6)
    private BigDecimal kinhDo;

    @Column(name = "mac_dinh")
    private Boolean macDinh;

    protected DiaChiGiaoHang() {}

    public DiaChiGiaoHang(NguoiDung nguoiDung) {
        this.nguoiDung = nguoiDung;
    }

    public Long getMaDiaChi() { return maDiaChi; }
    public String getTenDiaChi() { return tenDiaChi; }
    public void setTenDiaChi(String tenDiaChi) { this.tenDiaChi = tenDiaChi; }
    public String getTenNguoiNhan() { return tenNguoiNhan; }
    public void setTenNguoiNhan(String tenNguoiNhan) { this.tenNguoiNhan = tenNguoiNhan; }
    public String getSdtNguoiNhan() { return sdtNguoiNhan; }
    public void setSdtNguoiNhan(String sdtNguoiNhan) { this.sdtNguoiNhan = sdtNguoiNhan; }
    public String getDiaChiChiTiet() { return diaChiChiTiet; }
    public void setDiaChiChiTiet(String diaChiChiTiet) { this.diaChiChiTiet = diaChiChiTiet; }
    public String getMaTinh() { return maTinh; }
    public void setMaTinh(String maTinh) { this.maTinh = maTinh; }
    public String getMaPhuongXa() { return maPhuongXa; }
    public void setMaPhuongXa(String maPhuongXa) { this.maPhuongXa = maPhuongXa; }
    public BigDecimal getViDo() { return viDo; }
    public void setViDo(BigDecimal viDo) { this.viDo = viDo; }
    public BigDecimal getKinhDo() { return kinhDo; }
    public void setKinhDo(BigDecimal kinhDo) { this.kinhDo = kinhDo; }
    public boolean isMacDinh() { return Boolean.TRUE.equals(macDinh); }
    public void markDefault() { macDinh = true; }
    public void clearDefault() { macDinh = null; }
}
