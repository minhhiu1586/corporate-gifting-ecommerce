CREATE TABLE phan_bo_giao_hang (
    ma_phan_bo BIGINT NOT NULL AUTO_INCREMENT,
    ma_diem_giao BIGINT NOT NULL,
    ma_dong_don BIGINT NOT NULL,
    so_luong INT NOT NULL,
    PRIMARY KEY (ma_phan_bo),
    CONSTRAINT uk_phan_bo_diem_dong UNIQUE (ma_diem_giao, ma_dong_don),
    INDEX idx_phan_bo_dong (ma_dong_don),
    CONSTRAINT fk_phan_bo_diem FOREIGN KEY (ma_diem_giao)
        REFERENCES diem_giao_hang (ma_diem_giao),
    CONSTRAINT fk_phan_bo_dong FOREIGN KEY (ma_dong_don)
        REFERENCES chi_tiet_don (ma_dong_don),
    CONSTRAINT chk_phan_bo_so_luong CHECK (so_luong > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
