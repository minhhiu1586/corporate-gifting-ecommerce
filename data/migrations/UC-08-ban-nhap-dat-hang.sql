CREATE TABLE ban_nhap_dat_hang (
    ma_nguoi_dung BIGINT NOT NULL,
    du_lieu JSON NOT NULL,
    phien_ban VARCHAR(36) NOT NULL,
    ngay_cap_nhat DATETIME(6) NOT NULL,
    het_han_luc DATETIME(6) NOT NULL,
    PRIMARY KEY (ma_nguoi_dung),
    CONSTRAINT fk_ban_nhap_nguoi_dung FOREIGN KEY (ma_nguoi_dung)
        REFERENCES nguoi_dung (ma_nguoi_dung) ON DELETE CASCADE,
    INDEX idx_nhap_het_han (het_han_luc)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
