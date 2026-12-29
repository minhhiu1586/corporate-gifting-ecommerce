INSERT INTO danh_muc (ten_danh_muc,duong_dan_slug,thu_tu_hien_thi,trang_thai,ngay_tao) VALUES ('Quà kiểm thử','qua-thu',0,TRUE,CURRENT_TIMESTAMP);
INSERT INTO hop_qua (ma_danh_muc,ma_sku,ten_hop_qua,duong_dan_slug,gia_co_ban,ton_kho,cho_phep_ca_nhan_hoa,trang_thai,ngay_tao) VALUES (1,'BOX01','Hộp quà kiểm thử','hop-qua-thu',200000,10,TRUE,'ACTIVE',CURRENT_TIMESTAMP);
INSERT INTO nguoi_dung (email,mat_khau_bam,ho_ten,vai_tro,so_lan_sai_mk,trang_thai,ngay_tao,ngay_cap_nhat) VALUES ('qr@example.invalid','disabled','Khách thử thiệp','KHACH_HANG',0,'ACTIVE',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
INSERT INTO mau_thiep (ten_mau_thiep,dip_le,goi_premium,phu_phi_premium,trang_thai,ngay_tao) VALUES ('Thiệp mẫu','Sinh nhật',FALSE,0,TRUE,CURRENT_TIMESTAMP);
INSERT INTO thiet_ke_ca_nhan (ma_nguoi_dung,ma_hop_qua,ma_mau_thiep,du_lieu_canvas,dung_goi_premium,phu_phi_premium,ngay_tao,ngay_cap_nhat) VALUES (1,1,1,'{}',FALSE,0,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
INSERT INTO don_hang (ma_nguoi_dung,so_don_hang,tam_tinh,giam_theo_so_luong,giam_voucher,tong_phu_phi_premium,mien_phi_premium,tong_phi_ship,tong_thanh_toan,xuat_hoa_don_vat,trang_thai,huy_tu_dong,ngay_tao) VALUES
(1,'QTV-PENDING',200000,0,0,0,FALSE,25000,225000,FALSE,'PENDING',FALSE,CURRENT_TIMESTAMP),
(1,'QTV-PAID',200000,0,0,0,FALSE,25000,225000,FALSE,'PAID',FALSE,CURRENT_TIMESTAMP),
(1,'QTV-PAID2',200000,0,0,0,FALSE,25000,225000,FALSE,'PAID',FALSE,CURRENT_TIMESTAMP),
(1,'QTV-PAID3',200000,0,0,0,FALSE,25000,225000,FALSE,'PAID',FALSE,CURRENT_TIMESTAMP);

INSERT INTO ma_qr_loi_chuc (ma_thiet_ke,ma_don_hang,ma_duy_nhat,loi_chuc,da_kich_hoat) VALUES
(1,2,'THIEP01','Chúc mừng sinh nhật!',TRUE),
(1,3,'THIEP02','Chúc mừng sinh nhật!',TRUE),
(1,4,'THIEP03','Chúc mừng sinh nhật!',TRUE),
(1,1,'CHO01','Chúc mừng sinh nhật!',FALSE);
