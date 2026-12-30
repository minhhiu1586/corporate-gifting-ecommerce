DROP PROCEDURE IF EXISTS qtv_uc08_draft_owner_fk;
DELIMITER $$
CREATE PROCEDURE qtv_uc08_draft_owner_fk()
BEGIN
    DECLARE fk_name VARCHAR(64);
    DECLARE delete_rule_name VARCHAR(16);
    DECLARE update_rule_name VARCHAR(16);

    IF @@SESSION.foreign_key_checks <> 1 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hãy bật kiểm tra khóa ngoại trước khi chạy';
    END IF;

    SELECT k.constraint_name, r.delete_rule, r.update_rule
      INTO fk_name, delete_rule_name, update_rule_name
      FROM information_schema.key_column_usage k
      JOIN information_schema.referential_constraints r
        USING (constraint_schema, table_name, constraint_name)
     WHERE k.table_schema = DATABASE()
       AND k.table_name = 'ban_nhap_dat_hang'
       AND k.column_name = 'ma_nguoi_dung'
       AND k.referenced_table_schema = DATABASE()
       AND k.referenced_table_name = 'nguoi_dung'
       AND k.referenced_column_name = 'ma_nguoi_dung';

    IF fk_name IS NULL OR (SELECT COUNT(*) FROM information_schema.key_column_usage
        WHERE table_schema = DATABASE() AND table_name = 'ban_nhap_dat_hang'
          AND constraint_name = fk_name) <> 1 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kiểm tra lại khóa ngoại của bản nháp';
    END IF;

    IF delete_rule_name IN ('NO ACTION', 'RESTRICT') THEN
        IF update_rule_name NOT IN ('NO ACTION', 'RESTRICT') THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kiểm tra quy tắc cập nhật chủ bản nháp';
        END IF;
        SET @qtv_draft_ddl = CONCAT(
            'ALTER TABLE ban_nhap_dat_hang DROP FOREIGN KEY `', REPLACE(fk_name, '`', '``'), '`, ',
            'ADD CONSTRAINT fk_ban_nhap_owner_cascade FOREIGN KEY (ma_nguoi_dung) ',
            'REFERENCES nguoi_dung (ma_nguoi_dung) ON DELETE CASCADE ON UPDATE ', update_rule_name
        );
        PREPARE qtv_draft_stmt FROM @qtv_draft_ddl;
        EXECUTE qtv_draft_stmt;
        DEALLOCATE PREPARE qtv_draft_stmt;
    ELSEIF delete_rule_name <> 'CASCADE' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kiểm tra quy tắc xóa chủ bản nháp';
    END IF;
END$$
DELIMITER ;
CALL qtv_uc08_draft_owner_fk();
DROP PROCEDURE qtv_uc08_draft_owner_fk;
