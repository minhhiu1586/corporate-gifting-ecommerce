package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.ColumnDefault;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "thiet_ke_ca_nhan", indexes = {
    @Index(name = "idx_thiet_ke_nguoi_dung", columnList = "ma_nguoi_dung"),
    @Index(name = "idx_thiet_ke_yeu_thich", columnList = "ma_nguoi_dung, yeu_thich")
})
public class ThietKeCaNhan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_thiet_ke")
    private Long maThietKe;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_nguoi_dung", nullable = false)
    private NguoiDung nguoiDung;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_hop_qua", nullable = false)
    private HopQua hopQua;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_mau_thiep", nullable = false)
    private MauThiep mauThiep;

    @Column(name = "ten_thiet_ke", length = 150)
    private String tenThietKe;

    @Column(name = "du_lieu_canvas", columnDefinition = "JSON", nullable = false)
    private String duLieuCanvas;

    @Column(name = "url_logo", length = 255)
    private String urlLogo;

    @Column(name = "url_chu_ky", length = 255)
    private String urlChuKy;

    @Column(name = "anh_xem_truoc_url", length = 255)
    private String anhXemTruocUrl;

    @Column(name = "dung_goi_premium", nullable = false)
    private Boolean dungGoiPremium = false;

    @Column(name = "phu_phi_premium", nullable = false, precision = 12, scale = 2)
    private BigDecimal phuPhiPremium = BigDecimal.ZERO;

    @ColumnDefault("false")
    @Column(name = "yeu_thich", nullable = false)
    private boolean yeuThich;

    @Column(name = "ngay_tao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();

    @Column(name = "ngay_cap_nhat", nullable = false)
    private LocalDateTime ngayCapNhat = LocalDateTime.now();

    @PreUpdate
    public void preUpdate() {
        this.ngayCapNhat = LocalDateTime.now();
    }

    public boolean usesPremium() {
        return Boolean.TRUE.equals(dungGoiPremium) || (phuPhiPremium != null && phuPhiPremium.signum() > 0)
                || (urlLogo != null && !urlLogo.isBlank()) || (urlChuKy != null && !urlChuKy.isBlank());
    }

    public Long getMaThietKe() { return maThietKe; }
    public void setMaThietKe(Long maThietKe) { this.maThietKe = maThietKe; }
    public NguoiDung getNguoiDung() { return nguoiDung; }
    public void setNguoiDung(NguoiDung nguoiDung) { this.nguoiDung = nguoiDung; }
    public HopQua getHopQua() { return hopQua; }
    public void setHopQua(HopQua hopQua) { this.hopQua = hopQua; }
    public MauThiep getMauThiep() { return mauThiep; }
    public void setMauThiep(MauThiep mauThiep) { this.mauThiep = mauThiep; }
    public String getTenThietKe() { return tenThietKe; }
    public void setTenThietKe(String tenThietKe) { this.tenThietKe = tenThietKe; }
    public String getDuLieuCanvas() { return duLieuCanvas; }
    public void setDuLieuCanvas(String duLieuCanvas) { this.duLieuCanvas = duLieuCanvas; }
    public String getUrlLogo() { return urlLogo; }
    public void setUrlLogo(String urlLogo) { this.urlLogo = urlLogo; }
    public String getUrlChuKy() { return urlChuKy; }
    public void setUrlChuKy(String urlChuKy) { this.urlChuKy = urlChuKy; }
    public String getAnhXemTruocUrl() { return anhXemTruocUrl; }
    public void setAnhXemTruocUrl(String anhXemTruocUrl) { this.anhXemTruocUrl = anhXemTruocUrl; }
    public Boolean getDungGoiPremium() { return dungGoiPremium; }
    public void setDungGoiPremium(Boolean dungGoiPremium) { this.dungGoiPremium = dungGoiPremium; }
    public BigDecimal getPhuPhiPremium() { return phuPhiPremium; }
    public void setPhuPhiPremium(BigDecimal phuPhiPremium) { this.phuPhiPremium = phuPhiPremium; }
    public LocalDateTime getNgayTao() { return ngayTao; }
    public void setNgayTao(LocalDateTime ngayTao) { this.ngayTao = ngayTao; }
    public LocalDateTime getNgayCapNhat() { return ngayCapNhat; }
    public void setNgayCapNhat(LocalDateTime ngayCapNhat) { this.ngayCapNhat = ngayCapNhat; }
}
