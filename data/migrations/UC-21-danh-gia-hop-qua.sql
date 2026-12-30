CREATE TABLE danh_gia_hop_qua (
    ma_danh_gia BIGINT NOT NULL AUTO_INCREMENT,
    ma_don_hang BIGINT NOT NULL,
    ma_hop_qua BIGINT NOT NULL,
    so_sao INT NOT NULL,
    nhan_xet VARCHAR(1000) NULL,
    bi_an BIT(1) NOT NULL DEFAULT b'0',
    ly_do_kiem_duyet VARCHAR(300) NULL,
    ngay_tao DATETIME(6) NOT NULL,
    ngay_cap_nhat DATETIME(6) NOT NULL,
    PRIMARY KEY (ma_danh_gia),
    UNIQUE KEY uk_danh_gia_don_qua (ma_don_hang, ma_hop_qua),
    KEY idx_danh_gia_cong_khai (ma_hop_qua, bi_an, ma_danh_gia),
    CONSTRAINT fk_danh_gia_don FOREIGN KEY (ma_don_hang) REFERENCES don_hang (ma_don_hang),
    CONSTRAINT fk_danh_gia_qua FOREIGN KEY (ma_hop_qua) REFERENCES hop_qua (ma_hop_qua),
    CONSTRAINT chk_danh_gia_sao CHECK (so_sao BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
