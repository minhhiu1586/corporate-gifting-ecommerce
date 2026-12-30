CREATE TABLE anh_danh_gia (
    ma_anh BIGINT NOT NULL AUTO_INCREMENT,
    ma_danh_gia BIGINT NOT NULL,
    public_id VARCHAR(100) NOT NULL,
    url VARCHAR(1024),
    xoa_luc DATETIME(6),
    PRIMARY KEY (ma_anh),
    UNIQUE KEY uk_anh_public_id (public_id),
    KEY idx_anh_review (ma_danh_gia, ma_anh),
    KEY idx_anh_cleanup (xoa_luc),
    CONSTRAINT fk_anh_danh_gia FOREIGN KEY (ma_danh_gia) REFERENCES danh_gia_hop_qua (ma_danh_gia)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
