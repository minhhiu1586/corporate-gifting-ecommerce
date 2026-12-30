package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "anh_danh_gia", indexes = {
        @Index(name = "idx_anh_review", columnList = "ma_danh_gia, ma_anh"),
        @Index(name = "idx_anh_cleanup", columnList = "xoa_luc")})
public class AnhDanhGia {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ma_anh")
    private Long maAnh;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ma_danh_gia", nullable = false)
    private DanhGiaHopQua danhGia;

    @Column(name = "public_id", nullable = false, unique = true, length = 100)
    private String publicId;

    @Column(name = "url", length = 1024)
    private String url;

    @Column(name = "xoa_luc")
    private LocalDateTime xoaLuc;

    protected AnhDanhGia() {}

    public AnhDanhGia(DanhGiaHopQua review, String publicId) {
        danhGia = review;
        this.publicId = publicId;
        xoaLuc = LocalDateTime.now().plusMinutes(30);
    }

    public void publish(String url) {
        this.url = url;
        xoaLuc = null;
    }

    public void retire() {
        xoaLuc = LocalDateTime.now();
    }

    public Long getMaAnh() { return maAnh; }
    public String getPublicId() { return publicId; }
    public String getUrl() { return url; }
    public LocalDateTime getXoaLuc() { return xoaLuc; }
}
