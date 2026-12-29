CREATE TABLE giao_dich_premium (
    ma_dang_ky BIGINT NOT NULL AUTO_INCREMENT,
    ma_nguoi_dung BIGINT NOT NULL,
    so_tien DECIMAL(12,2) NOT NULL,
    ngay_tao DATETIME(6) NOT NULL,
    han_thanh_toan DATETIME(6) NOT NULL,
    checkout_url VARCHAR(1024),
    ma_viet_qr TEXT,
    thanh_toan_luc DATETIME(6),
    bat_dau_luc DATETIME(6),
    het_han_luc DATETIME(6),
    da_nhac BIT(1) NOT NULL DEFAULT b'0',
    PRIMARY KEY (ma_dang_ky),
    CONSTRAINT fk_premium_nguoi_dung FOREIGN KEY (ma_nguoi_dung)
        REFERENCES nguoi_dung (ma_nguoi_dung),
    CONSTRAINT chk_premium_so_tien CHECK (so_tien > 0),
    CONSTRAINT chk_premium_thoi_han CHECK (
        (thanh_toan_luc IS NULL AND bat_dau_luc IS NULL AND het_han_luc IS NULL)
        OR (thanh_toan_luc IS NOT NULL AND bat_dau_luc IS NOT NULL AND het_han_luc IS NOT NULL
            AND bat_dau_luc >= thanh_toan_luc AND het_han_luc > bat_dau_luc)
    ),
    INDEX idx_premium_user_expiry (ma_nguoi_dung, het_han_luc),
    INDEX idx_premium_reminder (da_nhac, het_han_luc)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE thiet_ke_ca_nhan
    ADD COLUMN yeu_thich BIT(1) NOT NULL DEFAULT b'0',
    ADD INDEX idx_thiet_ke_yeu_thich (ma_nguoi_dung, yeu_thich);
