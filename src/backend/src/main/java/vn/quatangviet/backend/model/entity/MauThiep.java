package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "mau_thiep")
public class MauThiep {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_mau_thiep")
    private Long maMauThiep;

    @Column(name = "ten_mau_thiep", nullable = false, length = 120)
    private String tenMauThiep;

    @Column(name = "dip_le", nullable = false, length = 50)
    private String dipLe;

    @Column(name = "goi_premium", nullable = false)
    private Boolean goiPremium = false;

    @Column(name = "phu_phi_premium", nullable = false, precision = 12, scale = 2)
    private BigDecimal phuPhiPremium = BigDecimal.ZERO;

    @Column(name = "du_lieu_canvas_mau", columnDefinition = "JSON")
    private String duLieuCanvasMau;

    @Column(name = "anh_xem_truoc_url", length = 255)
    private String anhXemTruocUrl;

    @Column(name = "font_mac_dinh", length = 80)
    private String fontMacDinh;

    @Column(name = "trang_thai", nullable = false)
    private Boolean trangThai = true;

    @Column(name = "ngay_tao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();

    public Long getMaMauThiep() { return maMauThiep; }
    public void setMaMauThiep(Long maMauThiep) { this.maMauThiep = maMauThiep; }
    public String getTenMauThiep() { return tenMauThiep; }
    public void setTenMauThiep(String tenMauThiep) { this.tenMauThiep = tenMauThiep; }
    public String getDipLe() { return dipLe; }
    public void setDipLe(String dipLe) { this.dipLe = dipLe; }
    public Boolean getGoiPremium() { return goiPremium; }
    public void setGoiPremium(Boolean goiPremium) { this.goiPremium = goiPremium; }
    public BigDecimal getPhuPhiPremium() { return phuPhiPremium; }
    public void setPhuPhiPremium(BigDecimal phuPhiPremium) { this.phuPhiPremium = phuPhiPremium; }
    public String getDuLieuCanvasMau() { return duLieuCanvasMau; }
    public void setDuLieuCanvasMau(String duLieuCanvasMau) { this.duLieuCanvasMau = duLieuCanvasMau; }
    public String getAnhXemTruocUrl() { return anhXemTruocUrl; }
    public void setAnhXemTruocUrl(String anhXemTruocUrl) { this.anhXemTruocUrl = anhXemTruocUrl; }
    public String getFontMacDinh() { return fontMacDinh; }
    public void setFontMacDinh(String fontMacDinh) { this.fontMacDinh = fontMacDinh; }
    public Boolean getTrangThai() { return trangThai; }
    public void setTrangThai(Boolean trangThai) { this.trangThai = trangThai; }
    public LocalDateTime getNgayTao() { return ngayTao; }
    public void setNgayTao(LocalDateTime ngayTao) { this.ngayTao = ngayTao; }
}
