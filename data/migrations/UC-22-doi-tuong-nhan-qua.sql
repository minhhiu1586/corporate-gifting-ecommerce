CREATE TABLE hop_qua_doi_tuong (
    ma_hop_qua BIGINT NOT NULL,
    doi_tuong enum('BAN_BE','CAP_TREN','DOI_TAC','GIA_DINH','KHACH_HANG','NGUOI_YEU','NHAN_VIEN','THAY_CO') NOT NULL,
    PRIMARY KEY (ma_hop_qua, doi_tuong),
    KEY idx_qua_doi_tuong (doi_tuong, ma_hop_qua),
    CONSTRAINT fk_doi_tuong_hop_qua FOREIGN KEY (ma_hop_qua) REFERENCES hop_qua (ma_hop_qua)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
