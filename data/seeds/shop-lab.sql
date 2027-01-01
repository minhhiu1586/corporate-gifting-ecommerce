SET NAMES utf8mb4;
DROP PROCEDURE IF EXISTS shop_lab_extend;
DELIMITER $
CREATE PROCEDURE shop_lab_extend()
BEGIN
DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;
IF NOT (DATABASE() <=> 'corporate_gifting_m13_2026') OR @@port <> 33319
 OR (SELECT COUNT(*) FROM nguoi_dung WHERE email LIKE '%@example.invalid') <> 150
 OR (SELECT COUNT(*) FROM don_hang) <> 450 OR EXISTS(SELECT 1 FROM phan_bo_giao_hang)
THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Expected fresh local M1.3 fixture on 33319'; END IF;
START TRANSACTION;
INSERT INTO phan_bo_giao_hang(ma_diem_giao,ma_dong_don,so_luong)
WITH order_rows AS (SELECT *,SUM(so_luong) OVER(PARTITION BY ma_don_hang ORDER BY ma_dong_don) AS r FROM chi_tiet_don),
dest AS (SELECT *,SUM(so_hop_giao) OVER(PARTITION BY ma_don_hang ORDER BY ma_diem_giao) AS s FROM diem_giao_hang)
SELECT ma_diem_giao,ma_dong_don,LEAST(r,s)-GREATEST(r-so_luong,s-so_hop_giao)
FROM order_rows JOIN dest USING(ma_don_hang) WHERE r>s-so_hop_giao AND s>r-so_luong;
IF EXISTS(SELECT 1 FROM chi_tiet_don c LEFT JOIN phan_bo_giao_hang p USING(ma_dong_don) GROUP BY ma_dong_don HAVING COALESCE(SUM(p.so_luong),0)<>MAX(c.so_luong))
OR EXISTS(SELECT 1 FROM diem_giao_hang LEFT JOIN phan_bo_giao_hang USING(ma_diem_giao) GROUP BY ma_diem_giao HAVING COALESCE(SUM(so_luong),0)<>MAX(so_hop_giao))
THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Allocation mismatch'; END IF;
INSERT INTO hop_qua_doi_tuong(ma_hop_qua,doi_tuong)
SELECT ma_hop_qua,ELT(ma_danh_muc,'GIA_DINH','BAN_BE','NGUOI_YEU','KHACH_HANG','THAY_CO','DOI_TAC') FROM hop_qua
UNION SELECT ma_hop_qua,IF(MOD(ma_hop_qua,2),'CAP_TREN','NHAN_VIEN') FROM hop_qua;
INSERT INTO danh_gia_hop_qua(ma_don_hang,ma_hop_qua,so_sao,nhan_xet,bi_an,ngay_tao,ngay_cap_nhat)
SELECT DISTINCT ma_don_hang,ma_hop_qua,3+MOD(ma_don_hang,3),
ELT(1+MOD(ma_don_hang,3),'Góc hộp hơi móp khi nhận.','Hộp đẹp, giao đúng hẹn.','Thiệp đẹp, gói quà rất kỹ.'),0,ngay_tao+INTERVAL 7 DAY,ngay_tao+INTERVAL 7 DAY
FROM chi_tiet_don JOIN don_hang USING(ma_don_hang) WHERE trang_thai='DELIVERED' AND MOD(ma_don_hang,5)<>0;
INSERT INTO anh_danh_gia(ma_danh_gia,public_id,url)
SELECT ma_danh_gia,CONCAT('lab-',ma_danh_gia),'/assets/shop/gifts.webp' FROM danh_gia_hop_qua WHERE MOD(ma_danh_gia,7)=0;
INSERT INTO dia_chi_giao_hang(ma_nguoi_dung,ten_dia_chi,ten_nguoi_nhan,sdt_nguoi_nhan,dia_chi_chi_tiet,ma_tinh,ma_phuong_xa,vi_do,kinh_do,mac_dinh)
SELECT ma_nguoi_dung,'Văn phòng',ho_ten,'0900000000','12 Lê Lợi','79','26740',10.7735,106.7025,1 FROM nguoi_dung WHERE ma_nguoi_dung IN(1,2,101);
INSERT INTO muc_gio_hang(ma_nguoi_dung,ma_hop_qua,so_luong,ngay_tao,ngay_cap_nhat,da_gui_nhac_bo_quen)
VALUES(1,1,2,NOW(),NOW(),0),(101,2,50,NOW()-INTERVAL 2 DAY,NOW()-INTERVAL 2 DAY,0);
INSERT INTO ban_nhap_dat_hang(ma_nguoi_dung,du_lieu,phien_ban,ngay_cap_nhat,het_han_luc)
SELECT 1,JSON_OBJECT('form',JSON_OBJECT('shipments',JSON_ARRAY(),'xuatHoaDonVat',CAST('false' AS JSON)),'items',JSON_ARRAY(JSON_OBJECT('maMucGioHang',ma_muc_gio_hang,'soLuong',so_luong,'donGia',gia_co_ban))),UUID(),NOW(),NOW()+INTERVAL 12 HOUR FROM muc_gio_hang JOIN hop_qua USING(ma_hop_qua) WHERE ma_nguoi_dung=1;
INSERT INTO su_kien_da_luu(ma_nguoi_dung,ten_su_kien,loai_su_kien,ngay_dien_ra,nhac_truoc_so_ngay,trang_thai,ngay_tao)
VALUES(1,'Sinh nhật mẹ','Sinh nhật',CURDATE()+INTERVAL 7 DAY,7,1,NOW());
INSERT INTO giao_dich_premium(ma_nguoi_dung,so_tien,ngay_tao,han_thanh_toan,thanh_toan_luc,bat_dau_luc,het_han_luc,da_nhac)
SELECT ma_nguoi_dung,99000,t,t+INTERVAL 15 MINUTE,t,t,t+INTERVAL 30 DAY,0 FROM
(SELECT ma_nguoi_dung,NOW()-INTERVAL IF(ma_nguoi_dung=101,1,35) DAY t FROM nguoi_dung WHERE ma_nguoi_dung IN(2,101)) a;
INSERT INTO ma_giam_gia(ma_code,loai_giam,gia_tri_giam,don_toi_thieu,so_luot_da_dung,so_luot_toi_da,ngay_bat_dau,ngay_het_han,trang_thai,mo_ta)
VALUES('THU10','FIXED',10000,0,0,100,NOW()-INTERVAL 1 DAY,NOW()+INTERVAL 30 DAY,1,'Giảm 10.000 đồng');
COMMIT;
END$$
DELIMITER ;
CALL shop_lab_extend();
DROP PROCEDURE shop_lab_extend;
