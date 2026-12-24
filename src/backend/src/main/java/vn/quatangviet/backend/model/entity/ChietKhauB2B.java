package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "chiet_khau_b2b", indexes = {
    @Index(name = "idx_chiet_khau_hop_qua", columnList = "ma_hop_qua")
})
public class ChietKhauB2B {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_bac")
    private Long maBac;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_hop_qua", nullable = false)
    private HopQua hopQua;

    @Column(name = "so_luong_toi_thieu", nullable = false)
    private Integer soLuongToiThieu;

    @Column(name = "so_luong_toi_da")
    private Integer soLuongToiDa;

    @Column(name = "phan_tram_giam", nullable = false, precision = 5, scale = 2)
    private BigDecimal phanTramGiam;

    @Column(name = "gia_uu_dai", precision = 12, scale = 2)
    private BigDecimal giaUuDai;

    @Column(name = "trang_thai", nullable = false)
    private Boolean trangThai = true;

    public Long getMaBac() { return maBac; }
    public void setMaBac(Long maBac) { this.maBac = maBac; }
    public HopQua getHopQua() { return hopQua; }
    public void setHopQua(HopQua hopQua) { this.hopQua = hopQua; }
    public Integer getSoLuongToiThieu() { return soLuongToiThieu; }
    public void setSoLuongToiThieu(Integer soLuongToiThieu) { this.soLuongToiThieu = soLuongToiThieu; }
    public Integer getSoLuongToiDa() { return soLuongToiDa; }
    public void setSoLuongToiDa(Integer soLuongToiDa) { this.soLuongToiDa = soLuongToiDa; }
    public BigDecimal getPhanTramGiam() { return phanTramGiam; }
    public void setPhanTramGiam(BigDecimal phanTramGiam) { this.phanTramGiam = phanTramGiam; }
    public BigDecimal getGiaUuDai() { return giaUuDai; }
    public void setGiaUuDai(BigDecimal giaUuDai) { this.giaUuDai = giaUuDai; }
    public Boolean getTrangThai() { return trangThai; }
    public void setTrangThai(Boolean trangThai) { this.trangThai = trangThai; }
}
