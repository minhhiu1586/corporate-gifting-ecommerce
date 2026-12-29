package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "ma_qr_loi_chuc", indexes = {
    @Index(name = "idx_qr_don_hang", columnList = "ma_don_hang")
})
public class MaQrLoiChuc {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_qr")
    private Long maQr;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_thiet_ke", nullable = false)
    private ThietKeCaNhan thietKeCaNhan;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_don_hang")
    private DonHang donHang;

    @Column(name = "ma_duy_nhat", nullable = false, unique = true, length = 40)
    private String maDuyNhat;

    @Column(name = "ten_nguoi_gui", length = 120)
    private String tenNguoiGui;

    @Column(name = "ten_nguoi_nhan", length = 120)
    private String tenNguoiNhan;

    @Column(name = "loi_chuc", columnDefinition = "TEXT")
    private String loiChuc;

    @Column(name = "duong_dan_video", length = 255)
    private String duongDanVideo;

    @Column(name = "nhac_nen_url", length = 255)
    private String nhacNenUrl;

    @Column(name = "da_kich_hoat", nullable = false)
    private Boolean daKichHoat = false;

    @Column(name = "ngay_kich_hoat")
    private LocalDateTime ngayKichHoat;

    @Column(name = "ngay_het_han")
    private LocalDateTime ngayHetHan;

    public boolean choPhepXem(LocalDateTime thoiDiem) {
        if (!Boolean.TRUE.equals(daKichHoat) || donHang == null) {
            return false;
        }
        if (ngayHetHan != null && !thoiDiem.isBefore(ngayHetHan)) {
            return false;
        }
        return switch (donHang.getTrangThai()) {
            case PAID, PREPARING, SHIPPING, DELIVERED -> true;
            case null, default -> false;
        };
    }

    public Long getMaQr() { return maQr; }
    public void setMaQr(Long maQr) { this.maQr = maQr; }
    public ThietKeCaNhan getThietKeCaNhan() { return thietKeCaNhan; }
    public void setThietKeCaNhan(ThietKeCaNhan thietKeCaNhan) { this.thietKeCaNhan = thietKeCaNhan; }
    public DonHang getDonHang() { return donHang; }
    public void setDonHang(DonHang donHang) { this.donHang = donHang; }
    public String getMaDuyNhat() { return maDuyNhat; }
    public void setMaDuyNhat(String maDuyNhat) { this.maDuyNhat = maDuyNhat; }
    public String getTenNguoiGui() { return tenNguoiGui; }
    public void setTenNguoiGui(String tenNguoiGui) { this.tenNguoiGui = tenNguoiGui; }
    public String getTenNguoiNhan() { return tenNguoiNhan; }
    public void setTenNguoiNhan(String tenNguoiNhan) { this.tenNguoiNhan = tenNguoiNhan; }
    public String getLoiChuc() { return loiChuc; }
    public void setLoiChuc(String loiChuc) { this.loiChuc = loiChuc; }
    public String getDuongDanVideo() { return duongDanVideo; }
    public void setDuongDanVideo(String duongDanVideo) { this.duongDanVideo = duongDanVideo; }
    public String getNhacNenUrl() { return nhacNenUrl; }
    public void setNhacNenUrl(String nhacNenUrl) { this.nhacNenUrl = nhacNenUrl; }
    public Boolean getDaKichHoat() { return daKichHoat; }
    public void setDaKichHoat(Boolean daKichHoat) { this.daKichHoat = daKichHoat; }
    public LocalDateTime getNgayKichHoat() { return ngayKichHoat; }
    public void setNgayKichHoat(LocalDateTime ngayKichHoat) { this.ngayKichHoat = ngayKichHoat; }
    public LocalDateTime getNgayHetHan() { return ngayHetHan; }
    public void setNgayHetHan(LocalDateTime ngayHetHan) { this.ngayHetHan = ngayHetHan; }
}
