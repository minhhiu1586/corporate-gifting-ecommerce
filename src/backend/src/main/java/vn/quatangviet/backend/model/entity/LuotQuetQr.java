package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "luot_quet_qr", indexes = {
    @Index(name = "idx_luot_quet_qr", columnList = "ma_qr"),
    @Index(name = "idx_luot_quet_thoi_diem", columnList = "thoi_diem_quet")
})
public class LuotQuetQr {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_luot_quet")
    private Long maLuotQuet;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ma_qr", nullable = false)
    private MaQrLoiChuc maQrLoiChuc;

    @Column(name = "thoi_diem_quet", nullable = false)
    private LocalDateTime thoiDiemQuet = LocalDateTime.now();

    @Column(name = "ip_bam", nullable = false, length = 64)
    private String ipBam;

    @Column(name = "user_agent", length = 255)
    private String userAgent;

    @Column(name = "loai_thiet_bi", length = 20)
    private String loaiThietBi;

    @Column(name = "quoc_gia_tinh", length = 80)
    private String quocGiaTinh;

    @Column(name = "nghi_ngo_spam", nullable = false)
    private Boolean nghiNgoSpam = false;

    public Long getMaLuotQuet() { return maLuotQuet; }
    public void setMaLuotQuet(Long maLuotQuet) { this.maLuotQuet = maLuotQuet; }
    public MaQrLoiChuc getMaQrLoiChuc() { return maQrLoiChuc; }
    public void setMaQrLoiChuc(MaQrLoiChuc maQrLoiChuc) { this.maQrLoiChuc = maQrLoiChuc; }
    public LocalDateTime getThoiDiemQuet() { return thoiDiemQuet; }
    public void setThoiDiemQuet(LocalDateTime thoiDiemQuet) { this.thoiDiemQuet = thoiDiemQuet; }
    public String getIpBam() { return ipBam; }
    public void setIpBam(String ipBam) { this.ipBam = ipBam; }
    public String getUserAgent() { return userAgent; }
    public void setUserAgent(String userAgent) { this.userAgent = userAgent; }
    public String getLoaiThietBi() { return loaiThietBi; }
    public void setLoaiThietBi(String loaiThietBi) { this.loaiThietBi = loaiThietBi; }
    public String getQuocGiaTinh() { return quocGiaTinh; }
    public void setQuocGiaTinh(String quocGiaTinh) { this.quocGiaTinh = quocGiaTinh; }
    public Boolean getNghiNgoSpam() { return nghiNgoSpam; }
    public void setNghiNgoSpam(Boolean nghiNgoSpam) { this.nghiNgoSpam = nghiNgoSpam; }
}
