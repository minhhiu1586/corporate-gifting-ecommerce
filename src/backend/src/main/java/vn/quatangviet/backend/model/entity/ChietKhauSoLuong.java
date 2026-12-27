package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "chiet_khau_so_luong", uniqueConstraints = @UniqueConstraint(
    name = "uk_chiet_khau_hop_qua_nguong", columnNames = {"ma_hop_qua", "so_luong_toi_thieu"}
))
public class ChietKhauSoLuong {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_bac")
    private Long maBac;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_hop_qua", nullable = false)
    private HopQua hopQua;

    @Column(name = "so_luong_toi_thieu", nullable = false)
    private Integer soLuongToiThieu;

    @Column(name = "phan_tram_giam", nullable = false, precision = 5, scale = 2)
    private BigDecimal phanTramGiam;

    @Column(name = "trang_thai", nullable = false)
    private Boolean trangThai = true;

    public Long getMaBac() { return maBac; }
    public void setMaBac(Long maBac) { this.maBac = maBac; }
    public HopQua getHopQua() { return hopQua; }
    public void setHopQua(HopQua hopQua) { this.hopQua = hopQua; }
    public Integer getSoLuongToiThieu() { return soLuongToiThieu; }
    public void setSoLuongToiThieu(Integer soLuongToiThieu) { this.soLuongToiThieu = soLuongToiThieu; }
    public BigDecimal getPhanTramGiam() { return phanTramGiam; }
    public void setPhanTramGiam(BigDecimal phanTramGiam) { this.phanTramGiam = phanTramGiam; }
    public Boolean getTrangThai() { return trangThai; }
    public void setTrangThai(Boolean trangThai) { this.trangThai = trangThai; }
}
