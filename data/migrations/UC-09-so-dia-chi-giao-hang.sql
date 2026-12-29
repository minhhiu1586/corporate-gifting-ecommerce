CREATE TABLE dia_chi_giao_hang (
    ma_dia_chi BIGINT NOT NULL AUTO_INCREMENT,
    ma_nguoi_dung BIGINT NOT NULL,
    ten_dia_chi VARCHAR(40),
    ten_nguoi_nhan VARCHAR(100) NOT NULL,
    sdt_nguoi_nhan VARCHAR(15) NOT NULL,
    dia_chi_chi_tiet VARCHAR(255) NOT NULL,
    ma_tinh VARCHAR(2) NOT NULL,
    ma_phuong_xa VARCHAR(5) NOT NULL,
    vi_do DECIMAL(9,6) NOT NULL,
    kinh_do DECIMAL(9,6) NOT NULL,
    mac_dinh BIT(1) NULL,
    PRIMARY KEY (ma_dia_chi),
    CONSTRAINT fk_dia_chi_nguoi_dung FOREIGN KEY (ma_nguoi_dung)
        REFERENCES nguoi_dung (ma_nguoi_dung),
    CONSTRAINT uk_dia_chi_mac_dinh UNIQUE (ma_nguoi_dung, mac_dinh),
    CONSTRAINT chk_dia_chi_mac_dinh CHECK (mac_dinh IS NULL OR mac_dinh = 1),
    CONSTRAINT chk_dia_chi_vi_do CHECK (vi_do BETWEEN -90 AND 90),
    CONSTRAINT chk_dia_chi_kinh_do CHECK (kinh_do BETWEEN -180 AND 180)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
