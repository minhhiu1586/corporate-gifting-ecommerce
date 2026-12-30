package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.Check;
import org.hibernate.annotations.ColumnDefault;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Check(name = "chk_premium_so_tien", constraints = "so_tien > 0")
@Check(name = "chk_premium_thoi_han", constraints = """
        (thanh_toan_luc IS NULL AND bat_dau_luc IS NULL AND het_han_luc IS NULL)
        OR (thanh_toan_luc IS NOT NULL AND bat_dau_luc IS NOT NULL AND het_han_luc IS NOT NULL
            AND bat_dau_luc >= thanh_toan_luc AND het_han_luc > bat_dau_luc)
        """)
@Table(name = "giao_dich_premium", indexes = {
        @Index(name = "idx_premium_user_expiry", columnList = "ma_nguoi_dung, het_han_luc"),
        @Index(name = "idx_premium_reminder", columnList = "da_nhac, het_han_luc")
})
public class GiaoDichPremium {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_dang_ky")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ma_nguoi_dung", nullable = false)
    private NguoiDung nguoiDung;

    @Column(name = "so_tien", nullable = false, precision = 12, scale = 2)
    private BigDecimal soTien;

    @Column(name = "ngay_tao", nullable = false)
    private LocalDateTime ngayTao;

    @Column(name = "han_thanh_toan", nullable = false)
    private LocalDateTime hanThanhToan;

    @Column(name = "checkout_url", length = 1024)
    private String checkoutUrl;

    @Column(name = "ma_viet_qr", columnDefinition = "TEXT")
    private String maVietQr;

    @Column(name = "thanh_toan_luc")
    private LocalDateTime thanhToanLuc;

    @Column(name = "bat_dau_luc")
    private LocalDateTime batDauLuc;

    @Column(name = "het_han_luc")
    private LocalDateTime hetHanLuc;

    @Column(name = "da_nhac", nullable = false)
    @ColumnDefault("false")
    private boolean daNhac;

    protected GiaoDichPremium() {}

    public GiaoDichPremium(NguoiDung user, BigDecimal amount, LocalDateTime now) {
        nguoiDung = user;
        soTien = amount;
        ngayTao = now;
        hanThanhToan = now.plusMinutes(15);
    }

    public void attachLink(String url, String qrCode) {
        checkoutUrl = url;
        maVietQr = qrCode;
    }

    public void activate(LocalDateTime now, LocalDateTime previousEnd, int days) {
        if (thanhToanLuc != null) {
            return;
        }
        thanhToanLuc = now;
        batDauLuc = previousEnd != null && previousEnd.isAfter(now) ? previousEnd : now;
        hetHanLuc = batDauLuc.plusDays(days);
    }

    public Long getId() { return id; }
    public NguoiDung getNguoiDung() { return nguoiDung; }
    public BigDecimal getSoTien() { return soTien; }
    public LocalDateTime getHanThanhToan() { return hanThanhToan; }
    public String getCheckoutUrl() { return checkoutUrl; }
    public String getMaVietQr() { return maVietQr; }
    public LocalDateTime getHetHanLuc() { return hetHanLuc; }
    public boolean isDaNhac() { return daNhac; }
    public void markReminded() { daNhac = true; }
}
