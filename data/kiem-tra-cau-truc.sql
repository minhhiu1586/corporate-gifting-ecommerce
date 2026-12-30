SELECT DATABASE() AS ten_database, VERSION() AS phien_ban,
       @@SESSION.foreign_key_checks AS kiem_tra_khoa_ngoai;

WITH
expected_columns AS (
    SELECT * FROM JSON_TABLE(
        '[
            ["hop_qua_doi_tuong","ma_hop_qua","bigint","NO"],
            ["hop_qua_doi_tuong","doi_tuong","enum(''BAN_BE'',''CAP_TREN'',''DOI_TAC'',''GIA_DINH'',''KHACH_HANG'',''NGUOI_YEU'',''NHAN_VIEN'',''THAY_CO'')","NO"],
            ["anh_danh_gia","ma_anh","bigint","NO"],
            ["anh_danh_gia","ma_danh_gia","bigint","NO"],
            ["anh_danh_gia","public_id","varchar(100)","NO"],
            ["anh_danh_gia","url","varchar(1024)","YES"],
            ["anh_danh_gia","xoa_luc","datetime(6)","YES"],
            ["danh_gia_hop_qua","ma_danh_gia","bigint","NO"],
            ["danh_gia_hop_qua","ma_don_hang","bigint","NO"],
            ["danh_gia_hop_qua","ma_hop_qua","bigint","NO"],
            ["danh_gia_hop_qua","so_sao","int","NO"],
            ["danh_gia_hop_qua","nhan_xet","varchar(1000)","YES"],
            ["danh_gia_hop_qua","bi_an","bit(1)","NO"],
            ["danh_gia_hop_qua","ly_do_kiem_duyet","varchar(300)","YES"],
            ["danh_gia_hop_qua","ngay_tao","datetime(6)","NO"],
            ["danh_gia_hop_qua","ngay_cap_nhat","datetime(6)","NO"],
            ["ban_nhap_dat_hang","du_lieu","json","NO"],
            ["ban_nhap_dat_hang","het_han_luc","datetime(6)","NO"],
            ["ban_nhap_dat_hang","ma_nguoi_dung","bigint","NO"],
            ["ban_nhap_dat_hang","ngay_cap_nhat","datetime(6)","NO"],
            ["ban_nhap_dat_hang","phien_ban","varchar(36)","NO"],
            ["chi_tiet_don","don_gia","decimal(12,2)","NO"],
            ["chi_tiet_don","ma_don_hang","bigint","NO"],
            ["chi_tiet_don","ma_dong_don","bigint","NO"],
            ["chi_tiet_don","ma_hop_qua","bigint","NO"],
            ["chi_tiet_don","ma_thiet_ke","bigint","YES"],
            ["chi_tiet_don","phan_tram_giam","decimal(5,2)","NO"],
            ["chi_tiet_don","phu_phi_premium","decimal(12,2)","NO"],
            ["chi_tiet_don","so_luong","int","NO"],
            ["chi_tiet_don","ten_hop_qua_luc_dat","varchar(150)","NO"],
            ["chi_tiet_don","thanh_tien","decimal(12,2)","NO"],
            ["chien_dich_mua","banner_desktop_url","varchar(255)","YES"],
            ["chien_dich_mua","banner_mobile_url","varchar(255)","YES"],
            ["chien_dich_mua","dang_kich_hoat","bit(1)","NO"],
            ["chien_dich_mua","dip_le","varchar(50)","NO"],
            ["chien_dich_mua","duong_dan_slug","varchar(140)","NO"],
            ["chien_dich_mua","hieu_ung_dong","varchar(30)","YES"],
            ["chien_dich_mua","khoa_giao_dien","varchar(30)","NO"],
            ["chien_dich_mua","ma_chien_dich","bigint","NO"],
            ["chien_dich_mua","mau_chu_dao","varchar(20)","YES"],
            ["chien_dich_mua","ngay_bat_dau","date","NO"],
            ["chien_dich_mua","ngay_ket_thuc","date","NO"],
            ["chien_dich_mua","ngay_tao","datetime(6)","NO"],
            ["chien_dich_mua","ten_chien_dich","varchar(120)","NO"],
            ["chiet_khau_so_luong","ma_bac","bigint","NO"],
            ["chiet_khau_so_luong","ma_hop_qua","bigint","NO"],
            ["chiet_khau_so_luong","phan_tram_giam","decimal(5,2)","NO"],
            ["chiet_khau_so_luong","so_luong_toi_thieu","int","NO"],
            ["chiet_khau_so_luong","trang_thai","bit(1)","NO"],
            ["danh_muc","anh_bia_url","varchar(255)","YES"],
            ["danh_muc","dip_le","varchar(50)","YES"],
            ["danh_muc","duong_dan_slug","varchar(120)","NO"],
            ["danh_muc","ma_danh_muc","bigint","NO"],
            ["danh_muc","mo_ta","text","YES"],
            ["danh_muc","ngay_tao","datetime(6)","NO"],
            ["danh_muc","ten_danh_muc","varchar(100)","NO"],
            ["danh_muc","thu_tu_hien_thi","int","NO"],
            ["danh_muc","trang_thai","bit(1)","NO"],
            ["dia_chi_giao_hang","dia_chi_chi_tiet","varchar(255)","NO"],
            ["dia_chi_giao_hang","kinh_do","decimal(9,6)","NO"],
            ["dia_chi_giao_hang","ma_dia_chi","bigint","NO"],
            ["dia_chi_giao_hang","ma_nguoi_dung","bigint","NO"],
            ["dia_chi_giao_hang","ma_phuong_xa","varchar(5)","NO"],
            ["dia_chi_giao_hang","ma_tinh","varchar(2)","NO"],
            ["dia_chi_giao_hang","mac_dinh","bit(1)","YES"],
            ["dia_chi_giao_hang","sdt_nguoi_nhan","varchar(15)","NO"],
            ["dia_chi_giao_hang","ten_dia_chi","varchar(40)","YES"],
            ["dia_chi_giao_hang","ten_nguoi_nhan","varchar(100)","NO"],
            ["dia_chi_giao_hang","vi_do","decimal(9,6)","NO"],
            ["diem_giao_hang","dia_chi_chi_tiet","varchar(255)","NO"],
            ["diem_giao_hang","khoang_cach_km","decimal(8,2)","YES"],
            ["diem_giao_hang","kinh_do","decimal(9,6)","YES"],
            ["diem_giao_hang","ma_diem_giao","bigint","NO"],
            ["diem_giao_hang","ma_don_hang","bigint","NO"],
            ["diem_giao_hang","ma_van_don","varchar(50)","YES"],
            ["diem_giao_hang","phi_van_chuyen","decimal(12,2)","NO"],
            ["diem_giao_hang","phuong_xa","varchar(80)","YES"],
            ["diem_giao_hang","quan_huyen","varchar(80)","YES"],
            ["diem_giao_hang","sdt_nguoi_nhan","varchar(15)","NO"],
            ["diem_giao_hang","so_hop_giao","int","NO"],
            ["diem_giao_hang","ten_nguoi_nhan","varchar(100)","NO"],
            ["diem_giao_hang","tinh_thanh","varchar(80)","NO"],
            ["diem_giao_hang","trang_thai_giao","varchar(20)","NO"],
            ["diem_giao_hang","vi_do","decimal(9,6)","YES"],
            ["don_hang","giam_theo_so_luong","decimal(12,2)","NO"],
            ["don_hang","giam_voucher","decimal(12,2)","NO"],
            ["don_hang","hoa_don_pdf_url","varchar(255)","YES"],
            ["don_hang","huy_tu_dong","tinyint(1)","NO"],
            ["don_hang","ly_do_huy","varchar(255)","YES"],
            ["don_hang","ma_don_hang","bigint","NO"],
            ["don_hang","ma_nguoi_dung","bigint","NO"],
            ["don_hang","ma_so_thue_vat","varchar(20)","YES"],
            ["don_hang","ma_voucher","bigint","YES"],
            ["don_hang","mien_phi_premium","bit(1)","NO"],
            ["don_hang","ngay_tao","datetime(6)","NO"],
            ["don_hang","nguon_utm","varchar(80)","YES"],
            ["don_hang","so_don_hang","varchar(30)","NO"],
            ["don_hang","tam_tinh","decimal(12,2)","NO"],
            ["don_hang","ten_cong_ty_vat","varchar(150)","YES"],
            ["don_hang","thoi_diem_huy","datetime(6)","YES"],
            ["don_hang","tong_phi_ship","decimal(12,2)","NO"],
            ["don_hang","tong_phu_phi_premium","decimal(12,2)","NO"],
            ["don_hang","tong_thanh_toan","decimal(12,2)","NO"],
            ["don_hang","trang_thai","enum(''CANCELLED'',''DELIVERED'',''PAID'',''PENDING'',''PREPARING'',''SHIPPING'')","NO"],
            ["don_hang","xuat_hoa_don_vat","bit(1)","NO"],
            ["giao_dich_premium","bat_dau_luc","datetime(6)","YES"],
            ["giao_dich_premium","checkout_url","varchar(1024)","YES"],
            ["giao_dich_premium","da_nhac","bit(1)","NO"],
            ["giao_dich_premium","han_thanh_toan","datetime(6)","NO"],
            ["giao_dich_premium","het_han_luc","datetime(6)","YES"],
            ["giao_dich_premium","ma_dang_ky","bigint","NO"],
            ["giao_dich_premium","ma_nguoi_dung","bigint","NO"],
            ["giao_dich_premium","ma_viet_qr","text","YES"],
            ["giao_dich_premium","ngay_tao","datetime(6)","NO"],
            ["giao_dich_premium","so_tien","decimal(12,2)","NO"],
            ["giao_dich_premium","thanh_toan_luc","datetime(6)","YES"],
            ["hop_qua","anh_dai_dien_url","varchar(255)","YES"],
            ["hop_qua","cho_phep_ca_nhan_hoa","bit(1)","NO"],
            ["hop_qua","duong_dan_slug","varchar(160)","NO"],
            ["hop_qua","gia_co_ban","decimal(12,2)","NO"],
            ["hop_qua","gia_niem_yet","decimal(12,2)","YES"],
            ["hop_qua","ma_danh_muc","bigint","NO"],
            ["hop_qua","ma_hop_qua","bigint","NO"],
            ["hop_qua","ma_sku","varchar(40)","NO"],
            ["hop_qua","mo_ta_chi_tiet","text","YES"],
            ["hop_qua","mo_ta_ngan","varchar(300)","YES"],
            ["hop_qua","ngay_tao","datetime(6)","NO"],
            ["hop_qua","ten_hop_qua","varchar(150)","NO"],
            ["hop_qua","thanh_phan_combo","json","YES"],
            ["hop_qua","ton_kho","int","NO"],
            ["hop_qua","trang_thai","varchar(20)","NO"],
            ["hop_qua","trong_luong_gram","int","YES"],
            ["luot_quet_qr","ip_bam","varchar(64)","NO"],
            ["luot_quet_qr","loai_thiet_bi","varchar(20)","YES"],
            ["luot_quet_qr","ma_luot_quet","bigint","NO"],
            ["luot_quet_qr","ma_qr","bigint","NO"],
            ["luot_quet_qr","nghi_ngo_spam","bit(1)","NO"],
            ["luot_quet_qr","quoc_gia_tinh","varchar(80)","YES"],
            ["luot_quet_qr","thoi_diem_quet","datetime(6)","NO"],
            ["luot_quet_qr","user_agent","varchar(255)","YES"],
            ["ma_giam_gia","don_toi_thieu","decimal(12,2)","NO"],
            ["ma_giam_gia","gia_tri_giam","decimal(12,2)","NO"],
            ["ma_giam_gia","giam_toi_da","decimal(12,2)","YES"],
            ["ma_giam_gia","loai_giam","varchar(20)","NO"],
            ["ma_giam_gia","ma_chien_dich","bigint","YES"],
            ["ma_giam_gia","ma_code","varchar(30)","NO"],
            ["ma_giam_gia","ma_voucher","bigint","NO"],
            ["ma_giam_gia","mo_ta","varchar(255)","YES"],
            ["ma_giam_gia","ngay_bat_dau","datetime(6)","NO"],
            ["ma_giam_gia","ngay_het_han","datetime(6)","NO"],
            ["ma_giam_gia","so_luot_da_dung","int","NO"],
            ["ma_giam_gia","so_luot_toi_da","int","NO"],
            ["ma_giam_gia","trang_thai","bit(1)","NO"],
            ["ma_qr_loi_chuc","da_kich_hoat","bit(1)","NO"],
            ["ma_qr_loi_chuc","duong_dan_video","varchar(255)","YES"],
            ["ma_qr_loi_chuc","loi_chuc","text","YES"],
            ["ma_qr_loi_chuc","ma_don_hang","bigint","YES"],
            ["ma_qr_loi_chuc","ma_duy_nhat","varchar(40)","NO"],
            ["ma_qr_loi_chuc","ma_qr","bigint","NO"],
            ["ma_qr_loi_chuc","ma_thiet_ke","bigint","NO"],
            ["ma_qr_loi_chuc","ngay_het_han","datetime(6)","YES"],
            ["ma_qr_loi_chuc","ngay_kich_hoat","datetime(6)","YES"],
            ["ma_qr_loi_chuc","nhac_nen_url","varchar(255)","YES"],
            ["ma_qr_loi_chuc","ten_nguoi_gui","varchar(120)","YES"],
            ["ma_qr_loi_chuc","ten_nguoi_nhan","varchar(120)","YES"],
            ["mau_thiep","anh_xem_truoc_url","varchar(255)","YES"],
            ["mau_thiep","dip_le","varchar(50)","NO"],
            ["mau_thiep","du_lieu_canvas_mau","json","YES"],
            ["mau_thiep","font_mac_dinh","varchar(80)","YES"],
            ["mau_thiep","goi_premium","bit(1)","NO"],
            ["mau_thiep","ma_mau_thiep","bigint","NO"],
            ["mau_thiep","ngay_tao","datetime(6)","NO"],
            ["mau_thiep","phu_phi_premium","decimal(12,2)","NO"],
            ["mau_thiep","ten_mau_thiep","varchar(120)","NO"],
            ["mau_thiep","trang_thai","bit(1)","NO"],
            ["muc_gio_hang","da_gui_nhac_bo_quen","bit(1)","NO"],
            ["muc_gio_hang","ma_hop_qua","bigint","NO"],
            ["muc_gio_hang","ma_muc_gio_hang","bigint","NO"],
            ["muc_gio_hang","ma_nguoi_dung","bigint","NO"],
            ["muc_gio_hang","ma_thiet_ke","bigint","YES"],
            ["muc_gio_hang","ngay_cap_nhat","datetime(6)","NO"],
            ["muc_gio_hang","ngay_tao","datetime(6)","NO"],
            ["muc_gio_hang","so_luong","int","NO"],
            ["nguoi_dung","anh_dai_dien_url","varchar(255)","YES"],
            ["nguoi_dung","dia_chi_xuat_vat","varchar(255)","YES"],
            ["nguoi_dung","email","varchar(100)","NO"],
            ["nguoi_dung","ho_ten","varchar(100)","NO"],
            ["nguoi_dung","khoa_den_luc","datetime(6)","YES"],
            ["nguoi_dung","ma_nguoi_dung","bigint","NO"],
            ["nguoi_dung","ma_so_thue","varchar(20)","YES"],
            ["nguoi_dung","mat_khau_bam","varchar(255)","NO"],
            ["nguoi_dung","ngay_cap_nhat","datetime(6)","NO"],
            ["nguoi_dung","ngay_tao","datetime(6)","NO"],
            ["nguoi_dung","so_dien_thoai","varchar(15)","YES"],
            ["nguoi_dung","so_lan_sai_mk","int","NO"],
            ["nguoi_dung","ten_cong_ty","varchar(150)","YES"],
            ["nguoi_dung","trang_thai","varchar(20)","NO"],
            ["nguoi_dung","vai_tro","varchar(20)","NO"],
            ["nhat_ky_an_toan","chi_tiet","text","YES"],
            ["nhat_ky_an_toan","da_xu_ly","bit(1)","NO"],
            ["nhat_ky_an_toan","endpoint","varchar(150)","YES"],
            ["nhat_ky_an_toan","ip_bam","varchar(64)","YES"],
            ["nhat_ky_an_toan","loai_canh_bao","varchar(40)","NO"],
            ["nhat_ky_an_toan","ma_canh_bao","bigint","NO"],
            ["nhat_ky_an_toan","ma_nguoi_dung","bigint","YES"],
            ["nhat_ky_an_toan","muc_do","varchar(15)","NO"],
            ["nhat_ky_an_toan","thoi_diem","datetime(6)","NO"],
            ["nhat_ky_hanh_vi","duong_dan_trang","varchar(255)","YES"],
            ["nhat_ky_hanh_vi","ip_bam","varchar(64)","YES"],
            ["nhat_ky_hanh_vi","loai_su_kien","varchar(30)","NO"],
            ["nhat_ky_hanh_vi","loai_thiet_bi","varchar(20)","YES"],
            ["nhat_ky_hanh_vi","ma_doi_tuong","bigint","YES"],
            ["nhat_ky_hanh_vi","ma_log","bigint","NO"],
            ["nhat_ky_hanh_vi","ma_nguoi_dung","bigint","YES"],
            ["nhat_ky_hanh_vi","ma_phien","varchar(64)","NO"],
            ["nhat_ky_hanh_vi","thoi_diem","datetime(6)","NO"],
            ["nhat_ky_hanh_vi","utm_campaign","varchar(80)","YES"],
            ["nhat_ky_hanh_vi","utm_medium","varchar(50)","YES"],
            ["nhat_ky_hanh_vi","utm_source","varchar(50)","YES"],
            ["phan_bo_giao_hang","ma_diem_giao","bigint","NO"],
            ["phan_bo_giao_hang","ma_dong_don","bigint","NO"],
            ["phan_bo_giao_hang","ma_phan_bo","bigint","NO"],
            ["phan_bo_giao_hang","so_luong","int","NO"],
            ["su_kien_da_luu","ghi_chu","varchar(300)","YES"],
            ["su_kien_da_luu","loai_su_kien","varchar(50)","YES"],
            ["su_kien_da_luu","ma_nguoi_dung","bigint","NO"],
            ["su_kien_da_luu","ma_su_kien","bigint","NO"],
            ["su_kien_da_luu","nam_nhac_gan_nhat","int","YES"],
            ["su_kien_da_luu","ngay_dien_ra","date","NO"],
            ["su_kien_da_luu","ngay_tao","datetime(6)","NO"],
            ["su_kien_da_luu","nhac_truoc_so_ngay","int","NO"],
            ["su_kien_da_luu","ten_su_kien","varchar(150)","NO"],
            ["su_kien_da_luu","trang_thai","bit(1)","NO"],
            ["thanh_toan","checkout_url","varchar(1024)","YES"],
            ["thanh_toan","chu_ky_hmac_hop_le","bit(1)","NO"],
            ["thanh_toan","cong_thanh_toan","varchar(20)","NO"],
            ["thanh_toan","don_vi_tien_te","varchar(10)","NO"],
            ["thanh_toan","du_lieu_phan_hoi","json","YES"],
            ["thanh_toan","ma_don_hang","bigint","NO"],
            ["thanh_toan","ma_giao_dich","varchar(80)","NO"],
            ["thanh_toan","ma_thanh_toan","bigint","NO"],
            ["thanh_toan","ma_viet_qr","text","YES"],
            ["thanh_toan","ma_xac_thuc_pdf","varchar(40)","YES"],
            ["thanh_toan","ngay_tao","datetime(6)","NO"],
            ["thanh_toan","so_tien","decimal(12,2)","NO"],
            ["thanh_toan","thoi_diem_thanh_toan","datetime(6)","YES"],
            ["thanh_toan","trang_thai","varchar(20)","NO"],
            ["thiet_ke_ca_nhan","anh_xem_truoc_url","varchar(255)","YES"],
            ["thiet_ke_ca_nhan","du_lieu_canvas","json","NO"],
            ["thiet_ke_ca_nhan","dung_goi_premium","bit(1)","NO"],
            ["thiet_ke_ca_nhan","ma_hop_qua","bigint","NO"],
            ["thiet_ke_ca_nhan","ma_mau_thiep","bigint","NO"],
            ["thiet_ke_ca_nhan","ma_nguoi_dung","bigint","NO"],
            ["thiet_ke_ca_nhan","ma_thiet_ke","bigint","NO"],
            ["thiet_ke_ca_nhan","ngay_cap_nhat","datetime(6)","NO"],
            ["thiet_ke_ca_nhan","ngay_tao","datetime(6)","NO"],
            ["thiet_ke_ca_nhan","phu_phi_premium","decimal(12,2)","NO"],
            ["thiet_ke_ca_nhan","ten_thiet_ke","varchar(150)","YES"],
            ["thiet_ke_ca_nhan","url_chu_ky","varchar(255)","YES"],
            ["thiet_ke_ca_nhan","url_logo","varchar(255)","YES"],
            ["thiet_ke_ca_nhan","yeu_thich","bit(1)","NO"]
        ]', '$[*]' COLUMNS (
            tbl VARCHAR(128) PATH '$[0]',
            col VARCHAR(128) PATH '$[1]',
            kind VARCHAR(128) PATH '$[2]',
            nullable VARCHAR(128) PATH '$[3]'
        )
    ) AS spec
),
expected_indexes AS (
    SELECT * FROM JSON_TABLE(
        '[
            ["hop_qua_doi_tuong","PRIMARY","ma_hop_qua,doi_tuong"],
            ["hop_qua_doi_tuong","INDEX","doi_tuong,ma_hop_qua"],
            ["anh_danh_gia","PRIMARY","ma_anh"],
            ["anh_danh_gia","UNIQUE","public_id"],
            ["anh_danh_gia","INDEX","ma_danh_gia,ma_anh"],
            ["anh_danh_gia","INDEX","xoa_luc"],
            ["danh_gia_hop_qua","PRIMARY","ma_danh_gia"],
            ["danh_gia_hop_qua","UNIQUE","ma_don_hang,ma_hop_qua"],
            ["danh_gia_hop_qua","INDEX","ma_hop_qua,bi_an,ma_danh_gia"],
            ["ban_nhap_dat_hang","INDEX","het_han_luc"],
            ["ban_nhap_dat_hang","PRIMARY","ma_nguoi_dung"],
            ["chi_tiet_don","INDEX","ma_hop_qua"],
            ["chi_tiet_don","INDEX","ma_thiet_ke"],
            ["chi_tiet_don","INDEX","ma_don_hang"],
            ["chi_tiet_don","PRIMARY","ma_dong_don"],
            ["chien_dich_mua","PRIMARY","ma_chien_dich"],
            ["chien_dich_mua","UNIQUE","duong_dan_slug"],
            ["chiet_khau_so_luong","PRIMARY","ma_bac"],
            ["chiet_khau_so_luong","UNIQUE","ma_hop_qua,so_luong_toi_thieu"],
            ["danh_muc","PRIMARY","ma_danh_muc"],
            ["danh_muc","UNIQUE","duong_dan_slug"],
            ["dia_chi_giao_hang","PRIMARY","ma_dia_chi"],
            ["dia_chi_giao_hang","UNIQUE","ma_nguoi_dung,mac_dinh"],
            ["diem_giao_hang","INDEX","ma_don_hang"],
            ["diem_giao_hang","INDEX","tinh_thanh"],
            ["diem_giao_hang","PRIMARY","ma_diem_giao"],
            ["don_hang","INDEX","ma_voucher"],
            ["don_hang","INDEX","ngay_tao"],
            ["don_hang","INDEX","ma_nguoi_dung"],
            ["don_hang","INDEX","trang_thai"],
            ["don_hang","PRIMARY","ma_don_hang"],
            ["don_hang","UNIQUE","so_don_hang"],
            ["giao_dich_premium","INDEX","da_nhac,het_han_luc"],
            ["giao_dich_premium","INDEX","ma_nguoi_dung,het_han_luc"],
            ["giao_dich_premium","PRIMARY","ma_dang_ky"],
            ["hop_qua","INDEX","ma_danh_muc"],
            ["hop_qua","INDEX","gia_co_ban"],
            ["hop_qua","PRIMARY","ma_hop_qua"],
            ["hop_qua","UNIQUE","ma_sku"],
            ["hop_qua","UNIQUE","duong_dan_slug"],
            ["luot_quet_qr","INDEX","ma_qr"],
            ["luot_quet_qr","INDEX","thoi_diem_quet"],
            ["luot_quet_qr","PRIMARY","ma_luot_quet"],
            ["ma_giam_gia","INDEX","ma_chien_dich"],
            ["ma_giam_gia","PRIMARY","ma_voucher"],
            ["ma_giam_gia","UNIQUE","ma_code"],
            ["ma_qr_loi_chuc","INDEX","ma_thiet_ke"],
            ["ma_qr_loi_chuc","INDEX","ma_don_hang"],
            ["ma_qr_loi_chuc","PRIMARY","ma_qr"],
            ["ma_qr_loi_chuc","UNIQUE","ma_duy_nhat"],
            ["mau_thiep","PRIMARY","ma_mau_thiep"],
            ["muc_gio_hang","INDEX","ma_thiet_ke"],
            ["muc_gio_hang","INDEX","ma_hop_qua"],
            ["muc_gio_hang","INDEX","ma_nguoi_dung"],
            ["muc_gio_hang","PRIMARY","ma_muc_gio_hang"],
            ["nguoi_dung","INDEX","vai_tro"],
            ["nguoi_dung","PRIMARY","ma_nguoi_dung"],
            ["nguoi_dung","UNIQUE","email"],
            ["nhat_ky_an_toan","INDEX","ma_nguoi_dung"],
            ["nhat_ky_an_toan","INDEX","loai_canh_bao"],
            ["nhat_ky_an_toan","INDEX","thoi_diem"],
            ["nhat_ky_an_toan","PRIMARY","ma_canh_bao"],
            ["nhat_ky_hanh_vi","INDEX","ma_nguoi_dung"],
            ["nhat_ky_hanh_vi","INDEX","loai_su_kien"],
            ["nhat_ky_hanh_vi","INDEX","thoi_diem"],
            ["nhat_ky_hanh_vi","INDEX","utm_source,utm_campaign"],
            ["nhat_ky_hanh_vi","PRIMARY","ma_log"],
            ["phan_bo_giao_hang","INDEX","ma_dong_don"],
            ["phan_bo_giao_hang","PRIMARY","ma_phan_bo"],
            ["phan_bo_giao_hang","UNIQUE","ma_diem_giao,ma_dong_don"],
            ["su_kien_da_luu","INDEX","ma_nguoi_dung"],
            ["su_kien_da_luu","PRIMARY","ma_su_kien"],
            ["thanh_toan","INDEX","ma_don_hang"],
            ["thanh_toan","PRIMARY","ma_thanh_toan"],
            ["thanh_toan","UNIQUE","ma_giao_dich"],
            ["thiet_ke_ca_nhan","INDEX","ma_mau_thiep"],
            ["thiet_ke_ca_nhan","INDEX","ma_hop_qua"],
            ["thiet_ke_ca_nhan","INDEX","ma_nguoi_dung"],
            ["thiet_ke_ca_nhan","INDEX","ma_nguoi_dung,yeu_thich"],
            ["thiet_ke_ca_nhan","PRIMARY","ma_thiet_ke"]
        ]', '$[*]' COLUMNS (
            tbl VARCHAR(128) PATH '$[0]',
            kind VARCHAR(128) PATH '$[1]',
            cols VARCHAR(128) PATH '$[2]'
        )
    ) AS spec
),
expected_fk AS (
    SELECT * FROM JSON_TABLE(
        '[
            ["chi_tiet_don","ma_hop_qua","hop_qua","ma_hop_qua","RESTRICT"],
            ["su_kien_da_luu","ma_nguoi_dung","nguoi_dung","ma_nguoi_dung","RESTRICT"],
            ["dia_chi_giao_hang","ma_nguoi_dung","nguoi_dung","ma_nguoi_dung","RESTRICT"],
            ["chi_tiet_don","ma_don_hang","don_hang","ma_don_hang","RESTRICT"],
            ["muc_gio_hang","ma_thiet_ke","thiet_ke_ca_nhan","ma_thiet_ke","RESTRICT"],
            ["thiet_ke_ca_nhan","ma_mau_thiep","mau_thiep","ma_mau_thiep","RESTRICT"],
            ["phan_bo_giao_hang","ma_diem_giao","diem_giao_hang","ma_diem_giao","RESTRICT"],
            ["giao_dich_premium","ma_nguoi_dung","nguoi_dung","ma_nguoi_dung","RESTRICT"],
            ["ma_giam_gia","ma_chien_dich","chien_dich_mua","ma_chien_dich","RESTRICT"],
            ["phan_bo_giao_hang","ma_dong_don","chi_tiet_don","ma_dong_don","RESTRICT"],
            ["hop_qua","ma_danh_muc","danh_muc","ma_danh_muc","RESTRICT"],
            ["nhat_ky_hanh_vi","ma_nguoi_dung","nguoi_dung","ma_nguoi_dung","RESTRICT"],
            ["chi_tiet_don","ma_thiet_ke","thiet_ke_ca_nhan","ma_thiet_ke","RESTRICT"],
            ["thanh_toan","ma_don_hang","don_hang","ma_don_hang","RESTRICT"],
            ["don_hang","ma_nguoi_dung","nguoi_dung","ma_nguoi_dung","RESTRICT"],
            ["diem_giao_hang","ma_don_hang","don_hang","ma_don_hang","RESTRICT"],
            ["thiet_ke_ca_nhan","ma_hop_qua","hop_qua","ma_hop_qua","RESTRICT"],
            ["thiet_ke_ca_nhan","ma_nguoi_dung","nguoi_dung","ma_nguoi_dung","RESTRICT"],
            ["hop_qua_doi_tuong","ma_hop_qua","hop_qua","ma_hop_qua","RESTRICT"],
            ["anh_danh_gia","ma_danh_gia","danh_gia_hop_qua","ma_danh_gia","RESTRICT"],
            ["danh_gia_hop_qua","ma_don_hang","don_hang","ma_don_hang","RESTRICT"],
            ["danh_gia_hop_qua","ma_hop_qua","hop_qua","ma_hop_qua","RESTRICT"],
            ["ban_nhap_dat_hang","ma_nguoi_dung","nguoi_dung","ma_nguoi_dung","CASCADE"],
            ["muc_gio_hang","ma_hop_qua","hop_qua","ma_hop_qua","RESTRICT"],
            ["luot_quet_qr","ma_qr","ma_qr_loi_chuc","ma_qr","RESTRICT"],
            ["ma_qr_loi_chuc","ma_don_hang","don_hang","ma_don_hang","RESTRICT"],
            ["ma_qr_loi_chuc","ma_thiet_ke","thiet_ke_ca_nhan","ma_thiet_ke","RESTRICT"],
            ["muc_gio_hang","ma_nguoi_dung","nguoi_dung","ma_nguoi_dung","RESTRICT"],
            ["don_hang","ma_voucher","ma_giam_gia","ma_voucher","RESTRICT"],
            ["nhat_ky_an_toan","ma_nguoi_dung","nguoi_dung","ma_nguoi_dung","RESTRICT"],
            ["chiet_khau_so_luong","ma_hop_qua","hop_qua","ma_hop_qua","RESTRICT"]
        ]', '$[*]' COLUMNS (
            tbl VARCHAR(128) PATH '$[0]',
            col VARCHAR(128) PATH '$[1]',
            parent_tbl VARCHAR(128) PATH '$[2]',
            parent_col VARCHAR(128) PATH '$[3]',
            on_delete_rule VARCHAR(128) PATH '$[4]'
        )
    ) AS spec
),
expected_checks AS (
    SELECT * FROM JSON_TABLE(
        '[
            ["danh_gia_hop_qua","chk_danh_gia_sao"],
            ["dia_chi_giao_hang","chk_dia_chi_mac_dinh"],
            ["dia_chi_giao_hang","chk_dia_chi_vi_do"],
            ["dia_chi_giao_hang","chk_dia_chi_kinh_do"],
            ["giao_dich_premium","chk_premium_so_tien"],
            ["giao_dich_premium","chk_premium_thoi_han"],
            ["phan_bo_giao_hang","chk_phan_bo_so_luong"]
        ]', '$[*]' COLUMNS (
            tbl VARCHAR(128) PATH '$[0]',
            check_name VARCHAR(128) PATH '$[1]'
        )
    ) AS spec
),
present_tables AS (
    SELECT table_name AS tbl FROM information_schema.tables
    WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE'
),
actual_indexes AS (
    SELECT table_name AS tbl,
           CASE WHEN index_name = 'PRIMARY' THEN 'PRIMARY'
                WHEN non_unique = 0 THEN 'UNIQUE' ELSE 'INDEX' END AS kind,
           GROUP_CONCAT(column_name ORDER BY seq_in_index) AS cols
    FROM information_schema.statistics
    WHERE table_schema = DATABASE()
    GROUP BY table_name, index_name, non_unique
    HAVING COUNT(sub_part) = 0 AND COUNT(column_name) = COUNT(*)
),
actual_fk AS (
    SELECT k.table_name AS tbl, k.column_name AS col, k.referenced_table_name AS parent_tbl,
           k.referenced_column_name AS parent_col,
           IF(r.delete_rule = 'NO ACTION', 'RESTRICT', r.delete_rule) AS on_delete_rule
    FROM information_schema.key_column_usage k
    JOIN information_schema.referential_constraints r USING (constraint_schema, table_name, constraint_name)
    WHERE k.table_schema = DATABASE() AND k.referenced_table_schema = DATABASE()
      AND r.update_rule IN ('RESTRICT', 'NO ACTION')
      AND NOT EXISTS (
          SELECT 1 FROM information_schema.key_column_usage other
          WHERE other.constraint_schema = k.constraint_schema AND other.table_name = k.table_name
            AND other.constraint_name = k.constraint_name AND other.ordinal_position > 1
      )
),
active_checks AS (
    SELECT t.table_name AS tbl, t.constraint_name AS check_name,
           REGEXP_REPLACE(c.check_clause, '[`()[:space:]]', '') AS clause_text
    FROM information_schema.table_constraints t
    JOIN information_schema.check_constraints c USING (constraint_schema, constraint_name)
    WHERE t.table_schema = DATABASE() AND t.constraint_type = 'CHECK' AND t.enforced = 'YES'
)
SELECT 'CHUA_CHON_DATABASE' AS van_de, '-' AS ten_bang, 'SELECT DATABASE()' AS can_kiem_tra
WHERE DATABASE() IS NULL
UNION ALL
SELECT 'KHOA_NGOAI_DANG_TAT', '-', 'foreign_key_checks' WHERE @@SESSION.foreign_key_checks = 0
UNION ALL
SELECT DISTINCT 'THIEU_BANG', e.tbl, '-'
FROM expected_columns e LEFT JOIN present_tables p USING (tbl)
WHERE DATABASE() IS NOT NULL AND p.tbl IS NULL
UNION ALL
SELECT IF(c.column_name IS NULL, 'THIEU_COT', 'SAI_KIEU_HOAC_NULL'), e.tbl,
       CONCAT(e.col, ' ', e.kind, IF(e.nullable = 'YES', ' NULL', ' NOT NULL'))
FROM expected_columns e JOIN present_tables p USING (tbl)
LEFT JOIN information_schema.columns c
    ON c.table_schema = DATABASE() AND c.table_name = e.tbl AND c.column_name = e.col
WHERE c.column_name IS NULL OR c.is_nullable <> e.nullable
   OR REGEXP_REPLACE(c.column_type, '^(bigint|int)[(][0-9]+[)]$', c.data_type) <> e.kind
UNION ALL
SELECT 'THIEU_KHOA_HOAC_CHI_MUC', e.tbl, CONCAT(e.kind, ' (', e.cols, ')')
FROM expected_indexes e JOIN present_tables p USING (tbl)
LEFT JOIN actual_indexes a USING (tbl, kind, cols)
WHERE a.tbl IS NULL
UNION ALL
SELECT 'KIEM_TRA_KHOA_NGOAI', e.tbl,
       CONCAT(e.col, ' REFERENCES ', e.parent_tbl, '(', e.parent_col, ') ON DELETE ', e.on_delete_rule)
FROM expected_fk e JOIN present_tables p USING (tbl)
LEFT JOIN actual_fk a USING (tbl, col, parent_tbl, parent_col, on_delete_rule)
WHERE a.tbl IS NULL
UNION ALL
SELECT 'THIEU_CHECK_HOAC_DANG_TAT', e.tbl, e.check_name
FROM expected_checks e JOIN present_tables p USING (tbl)
WHERE NOT EXISTS (
    SELECT 1 FROM active_checks a WHERE a.tbl = e.tbl AND
        ((e.tbl = 'phan_bo_giao_hang' AND a.clause_text = 'so_luong>0')
        OR (e.tbl <> 'phan_bo_giao_hang' AND a.check_name = e.check_name))
)
UNION ALL
SELECT 'SAI_MAC_DINH', table_name, 'da_nhac DEFAULT 0'
FROM information_schema.columns
WHERE table_schema = DATABASE() AND table_name = 'giao_dich_premium'
  AND column_name = 'da_nhac' AND (column_default IS NULL OR column_default NOT IN ('0', 'b''0'''))
UNION ALL
SELECT 'CON_BANG_CU', tbl, 'UC-10' FROM present_tables WHERE tbl = 'chiet_khau_b2b'
UNION ALL
SELECT 'CON_COT_CU', table_name, column_name FROM information_schema.columns
WHERE table_schema = DATABASE() AND (
    (table_name = 'don_hang' AND column_name = 'giam_b2b')
    OR (table_name = 'chi_tiet_don' AND column_name = 'phan_tram_giam_b2b')
    OR (table_name = 'chiet_khau_so_luong' AND column_name IN ('so_luong_toi_da', 'gia_uu_dai'))
)
ORDER BY ten_bang, van_de, can_kiem_tra;
