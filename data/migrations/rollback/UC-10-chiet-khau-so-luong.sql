ALTER TABLE chi_tiet_don
    RENAME COLUMN phan_tram_giam TO phan_tram_giam_b2b;

ALTER TABLE don_hang
    RENAME COLUMN giam_theo_so_luong TO giam_b2b;

ALTER TABLE chiet_khau_so_luong
    DROP INDEX uk_chiet_khau_hop_qua_nguong,
    ADD COLUMN gia_uu_dai DECIMAL(12,2) NULL AFTER ma_bac,
    ADD COLUMN so_luong_toi_da INT NULL AFTER phan_tram_giam,
    RENAME TO chiet_khau_b2b;
