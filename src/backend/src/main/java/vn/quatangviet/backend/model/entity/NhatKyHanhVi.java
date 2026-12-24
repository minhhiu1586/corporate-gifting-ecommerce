package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "nhat_ky_hanh_vi", indexes = {
    @Index(name = "idx_hanh_vi_thoi_diem", columnList = "thoi_diem"),
    @Index(name = "idx_hanh_vi_loai", columnList = "loai_su_kien"),
    @Index(name = "idx_hanh_vi_utm", columnList = "utm_source,utm_campaign")
})
public class NhatKyHanhVi {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_log")
    private Long maLog;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_nguoi_dung")
    private NguoiDung nguoiDung;

    @Column(name = "ma_phien", nullable = false, length = 64)
    private String maPhien;

    @Column(name = "loai_su_kien", nullable = false, length = 30)
    private String loaiSuKien;

    @Column(name = "duong_dan_trang", length = 255)
    private String duongDanTrang;

    @Column(name = "ma_doi_tuong")
    private Long maDoiTuong;

    @Column(name = "utm_source", length = 50)
    private String utmSource = "direct";

    @Column(name = "utm_medium", length = 50)
    private String utmMedium;

    @Column(name = "utm_campaign", length = 80)
    private String utmCampaign;

    @Column(name = "loai_thiet_bi", length = 20)
    private String loaiThietBi;

    @Column(name = "ip_bam", length = 64)
    private String ipBam;

    @Column(name = "thoi_diem", nullable = false)
    private LocalDateTime thoiDiem = LocalDateTime.now();

    public Long getMaLog() { return maLog; }
    public void setMaLog(Long maLog) { this.maLog = maLog; }
    public NguoiDung getNguoiDung() { return nguoiDung; }
    public void setNguoiDung(NguoiDung nguoiDung) { this.nguoiDung = nguoiDung; }
    public String getMaPhien() { return maPhien; }
    public void setMaPhien(String maPhien) { this.maPhien = maPhien; }
    public String getLoaiSuKien() { return loaiSuKien; }
    public void setLoaiSuKien(String loaiSuKien) { this.loaiSuKien = loaiSuKien; }
    public String getDuongDanTrang() { return duongDanTrang; }
    public void setDuongDanTrang(String duongDanTrang) { this.duongDanTrang = duongDanTrang; }
    public Long getMaDoiTuong() { return maDoiTuong; }
    public void setMaDoiTuong(Long maDoiTuong) { this.maDoiTuong = maDoiTuong; }
    public String getUtmSource() { return utmSource; }
    public void setUtmSource(String utmSource) { this.utmSource = utmSource; }
    public String getUtmMedium() { return utmMedium; }
    public void setUtmMedium(String utmMedium) { this.utmMedium = utmMedium; }
    public String getUtmCampaign() { return utmCampaign; }
    public void setUtmCampaign(String utmCampaign) { this.utmCampaign = utmCampaign; }
    public String getLoaiThietBi() { return loaiThietBi; }
    public void setLoaiThietBi(String loaiThietBi) { this.loaiThietBi = loaiThietBi; }
    public String getIpBam() { return ipBam; }
    public void setIpBam(String ipBam) { this.ipBam = ipBam; }
    public LocalDateTime getThoiDiem() { return thoiDiem; }
    public void setThoiDiem(LocalDateTime thoiDiem) { this.thoiDiem = thoiDiem; }
}
