package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "chien_dich_mua")
public class ChienDichMua {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_chien_dich")
    private Long maChienDich;

    @Column(name = "ten_chien_dich", nullable = false, length = 120)
    private String tenChienDich;

    @Column(name = "duong_dan_slug", nullable = false, unique = true, length = 140)
    private String duongDanSlug;

    @Column(name = "dip_le", nullable = false, length = 50)
    private String dipLe;

    @Column(name = "khoa_giao_dien", nullable = false, length = 30)
    private String khoaGiaoDien;

    @Column(name = "hieu_ung_dong", length = 30)
    private String hieuUngDong;

    @Column(name = "mau_chu_dao", length = 20)
    private String mauChuDao;

    @Column(name = "banner_desktop_url", length = 255)
    private String bannerDesktopUrl;

    @Column(name = "banner_mobile_url", length = 255)
    private String bannerMobileUrl;

    @Column(name = "ngay_bat_dau", nullable = false)
    private LocalDate ngayBatDau;

    @Column(name = "ngay_ket_thuc", nullable = false)
    private LocalDate ngayKetThuc;

    @Column(name = "dang_kich_hoat", nullable = false)
    private Boolean dangKichHoat = false;

    @Column(name = "ngay_tao", nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();

    public Long getMaChienDich() { return maChienDich; }
    public void setMaChienDich(Long maChienDich) { this.maChienDich = maChienDich; }
    public String getTenChienDich() { return tenChienDich; }
    public void setTenChienDich(String tenChienDich) { this.tenChienDich = tenChienDich; }
    public String getDuongDanSlug() { return duongDanSlug; }
    public void setDuongDanSlug(String duongDanSlug) { this.duongDanSlug = duongDanSlug; }
    public String getDipLe() { return dipLe; }
    public void setDipLe(String dipLe) { this.dipLe = dipLe; }
    public String getKhoaGiaoDien() { return khoaGiaoDien; }
    public void setKhoaGiaoDien(String khoaGiaoDien) { this.khoaGiaoDien = khoaGiaoDien; }
    public String getHieuUngDong() { return hieuUngDong; }
    public void setHieuUngDong(String hieuUngDong) { this.hieuUngDong = hieuUngDong; }
    public String getMauChuDao() { return mauChuDao; }
    public void setMauChuDao(String mauChuDao) { this.mauChuDao = mauChuDao; }
    public String getBannerDesktopUrl() { return bannerDesktopUrl; }
    public void setBannerDesktopUrl(String bannerDesktopUrl) { this.bannerDesktopUrl = bannerDesktopUrl; }
    public String getBannerMobileUrl() { return bannerMobileUrl; }
    public void setBannerMobileUrl(String bannerMobileUrl) { this.bannerMobileUrl = bannerMobileUrl; }
    public LocalDate getNgayBatDau() { return ngayBatDau; }
    public void setNgayBatDau(LocalDate ngayBatDau) { this.ngayBatDau = ngayBatDau; }
    public LocalDate getNgayKetThuc() { return ngayKetThuc; }
    public void setNgayKetThuc(LocalDate ngayKetThuc) { this.ngayKetThuc = ngayKetThuc; }
    public Boolean getDangKichHoat() { return dangKichHoat; }
    public void setDangKichHoat(Boolean dangKichHoat) { this.dangKichHoat = dangKichHoat; }
    public LocalDateTime getNgayTao() { return ngayTao; }
    public void setNgayTao(LocalDateTime ngayTao) { this.ngayTao = ngayTao; }
}
