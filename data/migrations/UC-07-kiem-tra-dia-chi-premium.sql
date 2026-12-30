DROP PROCEDURE IF EXISTS qtv_uc07_uc09_add_checks;
DELIMITER $$
CREATE PROCEDURE qtv_uc07_uc09_add_checks()
BEGIN
    IF EXISTS (
        SELECT 1 FROM dia_chi_giao_hang
        WHERE mac_dinh = 0 OR vi_do NOT BETWEEN -90 AND 90 OR kinh_do NOT BETWEEN -180 AND 180
    ) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kiểm tra lại địa chỉ mặc định và tọa độ';
    END IF;

    IF EXISTS (
        SELECT 1 FROM giao_dich_premium
        WHERE so_tien <= 0 OR NOT (
            (thanh_toan_luc IS NULL AND bat_dau_luc IS NULL AND het_han_luc IS NULL)
            OR (thanh_toan_luc IS NOT NULL AND bat_dau_luc IS NOT NULL AND het_han_luc IS NOT NULL
                AND bat_dau_luc >= thanh_toan_luc AND het_han_luc > bat_dau_luc)
        )
    ) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kiểm tra số tiền và thời hạn Premium';
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_schema = DATABASE() AND constraint_type = 'CHECK' AND enforced = 'NO'
            AND table_name IN ('dia_chi_giao_hang', 'giao_dich_premium')
    ) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kiểm tra các ràng buộc đang bị tắt';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_schema = DATABASE() AND table_name = 'dia_chi_giao_hang'
            AND constraint_type = 'CHECK' AND constraint_name = 'chk_dia_chi_mac_dinh'
    ) THEN
        ALTER TABLE dia_chi_giao_hang ADD CONSTRAINT chk_dia_chi_mac_dinh
            CHECK (mac_dinh IS NULL OR mac_dinh = 1);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_schema = DATABASE() AND table_name = 'dia_chi_giao_hang'
            AND constraint_type = 'CHECK' AND constraint_name = 'chk_dia_chi_vi_do'
    ) THEN
        ALTER TABLE dia_chi_giao_hang ADD CONSTRAINT chk_dia_chi_vi_do
            CHECK (vi_do BETWEEN -90 AND 90);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_schema = DATABASE() AND table_name = 'dia_chi_giao_hang'
            AND constraint_type = 'CHECK' AND constraint_name = 'chk_dia_chi_kinh_do'
    ) THEN
        ALTER TABLE dia_chi_giao_hang ADD CONSTRAINT chk_dia_chi_kinh_do
            CHECK (kinh_do BETWEEN -180 AND 180);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_schema = DATABASE() AND table_name = 'giao_dich_premium'
            AND constraint_type = 'CHECK' AND constraint_name = 'chk_premium_so_tien'
    ) THEN
        ALTER TABLE giao_dich_premium ADD CONSTRAINT chk_premium_so_tien
            CHECK (so_tien > 0);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_schema = DATABASE() AND table_name = 'giao_dich_premium'
            AND constraint_type = 'CHECK' AND constraint_name = 'chk_premium_thoi_han'
    ) THEN
        ALTER TABLE giao_dich_premium ADD CONSTRAINT chk_premium_thoi_han
            CHECK ((thanh_toan_luc IS NULL AND bat_dau_luc IS NULL AND het_han_luc IS NULL)
            OR (thanh_toan_luc IS NOT NULL AND bat_dau_luc IS NOT NULL AND het_han_luc IS NOT NULL
                AND bat_dau_luc >= thanh_toan_luc AND het_han_luc > bat_dau_luc));
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'giao_dich_premium'
            AND column_name = 'da_nhac' AND NOT (column_default <=> 'b''0''')
    ) THEN
        ALTER TABLE giao_dich_premium ALTER COLUMN da_nhac SET DEFAULT b'0';
    END IF;
END$$
DELIMITER ;
CALL qtv_uc07_uc09_add_checks();
DROP PROCEDURE qtv_uc07_uc09_add_checks;
