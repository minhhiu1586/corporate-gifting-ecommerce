package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "ma_giam_gia")
public class MaGiamGia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_voucher")
    private Long maVoucher;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_chien_dich")
    private ChienDichMua chienDichMua;

    @Column(name = "ma_code", nullable = false, unique = true, length = 30)
    private String maCode;

    @Column(name = "mo_ta", length = 255)
    private String moTa;

    @Column(name = "loai_giam", nullable = false, length = 20)
    private String loaiGiam;

    @Column(name = "gia_tri_giam", nullable = false, precision = 12, scale = 2)
    private BigDecimal giaTriGiam;

    @Column(name = "giam_toi_da", precision = 12, scale = 2)
    private BigDecimal giamToiDa;

    @Column(name = "don_toi_thieu", nullable = false, precision = 12, scale = 2)
    private BigDecimal donToiThieu = BigDecimal.ZERO;

    @Column(name = "so_luot_toi_da", nullable = false)
    private Integer soLuotToiDa;

    @Column(name = "so_luot_da_dung", nullable = false)
    private Integer soLuotDaDung = 0;

    @Column(name = "ngay_bat_dau", nullable = false)
    private LocalDateTime ngayBatDau;

    @Column(name = "ngay_het_han", nullable = false)
    private LocalDateTime ngayHetHan;

    @Column(name = "trang_thai", nullable = false)
    private Boolean trangThai = true;

    public Long getMaVoucher() { return maVoucher; }
    public void setMaVoucher(Long maVoucher) { this.maVoucher = maVoucher; }
    public ChienDichMua getChienDichMua() { return chienDichMua; }
    public void setChienDichMua(ChienDichMua chienDichMua) { this.chienDichMua = chienDichMua; }
    public String getMaCode() { return maCode; }
    public void setMaCode(String maCode) { this.maCode = maCode; }
    public String getMoTa() { return moTa; }
    public void setMoTa(String moTa) { this.moTa = moTa; }
    public String getLoaiGiam() { return loaiGiam; }
    public void setLoaiGiam(String loaiGiam) { this.loaiGiam = loaiGiam; }
    public BigDecimal getGiaTriGiam() { return giaTriGiam; }
    public void setGiaTriGiam(BigDecimal giaTriGiam) { this.giaTriGiam = giaTriGiam; }
    public BigDecimal getGiamToiDa() { return giamToiDa; }
    public void setGiamToiDa(BigDecimal giamToiDa) { this.giamToiDa = giamToiDa; }
    public BigDecimal getDonToiThieu() { return donToiThieu; }
    public void setDonToiThieu(BigDecimal donToiThieu) { this.donToiThieu = donToiThieu; }
    public Integer getSoLuotToiDa() { return soLuotToiDa; }
    public void setSoLuotToiDa(Integer soLuotToiDa) { this.soLuotToiDa = soLuotToiDa; }
    public Integer getSoLuotDaDung() { return soLuotDaDung; }
    public void setSoLuotDaDung(Integer soLuotDaDung) { this.soLuotDaDung = soLuotDaDung; }
    public LocalDateTime getNgayBatDau() { return ngayBatDau; }
    public void setNgayBatDau(LocalDateTime ngayBatDau) { this.ngayBatDau = ngayBatDau; }
    public LocalDateTime getNgayHetHan() { return ngayHetHan; }
    public void setNgayHetHan(LocalDateTime ngayHetHan) { this.ngayHetHan = ngayHetHan; }
    public Boolean getTrangThai() { return trangThai; }
    public void setTrangThai(Boolean trangThai) { this.trangThai = trangThai; }
}
