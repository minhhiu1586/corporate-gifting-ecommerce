ALTER TABLE chiet_khau_b2b
    ADD CONSTRAINT uk_chiet_khau_hop_qua_nguong UNIQUE (ma_hop_qua, so_luong_toi_thieu),
    DROP COLUMN so_luong_toi_da,
    DROP COLUMN gia_uu_dai,
    RENAME TO chiet_khau_so_luong;

ALTER TABLE don_hang
    RENAME COLUMN giam_b2b TO giam_theo_so_luong;

ALTER TABLE chi_tiet_don
    RENAME COLUMN phan_tram_giam_b2b TO phan_tram_giam;
