package vn.quatangviet.backend.model.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "ban_nhap_dat_hang", indexes = @Index(name = "idx_nhap_het_han", columnList = "het_han_luc"))
public class BanNhapDatHang {

    @Id
    @Column(name = "ma_nguoi_dung")
    private Long maNguoiDung;

    @MapsId
    @OnDelete(action = OnDeleteAction.CASCADE)
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ma_nguoi_dung", foreignKey = @ForeignKey(name = "fk_ban_nhap_nguoi_dung"))
    private NguoiDung nguoiDung;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "du_lieu", nullable = false)
    private DraftSnapshot duLieu;

    @Column(name = "phien_ban", length = 36, nullable = false)
    private String phienBan;

    @Column(name = "ngay_cap_nhat", nullable = false)
    private LocalDateTime ngayCapNhat;

    @Column(name = "het_han_luc", nullable = false)
    private LocalDateTime hetHanLuc;

    protected BanNhapDatHang() {}

    public BanNhapDatHang(NguoiDung nguoiDung) {
        this.nguoiDung = nguoiDung;
    }

    public void update(DraftSnapshot snapshot, LocalDateTime now) {
        duLieu = snapshot;
        phienBan = UUID.randomUUID().toString();
        ngayCapNhat = now;
        hetHanLuc = now.plusHours(12);
    }

    public boolean isExpired(LocalDateTime now) {
        return !now.isBefore(hetHanLuc);
    }

    public DraftSnapshot getDuLieu() { return duLieu; }
    public String getPhienBan() { return phienBan; }
    public LocalDateTime getNgayCapNhat() { return ngayCapNhat; }
    public LocalDateTime getHetHanLuc() { return hetHanLuc; }
}
