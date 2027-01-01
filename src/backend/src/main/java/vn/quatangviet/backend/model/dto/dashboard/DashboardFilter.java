package vn.quatangviet.backend.model.dto.dashboard;

import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Locale;

/** Inclusive calendar dates in Asia/Ho_Chi_Minh; SQL always uses [start, end). */
public record DashboardFilter(LocalDate from, LocalDate to, String dipLe, String utmSource,
                              Long nhomCombo, String tinhThanh) {
    public DashboardFilter {
        if (from == null || to == null || from.getYear()<1000 || to.getYear()>9998
                || to.isBefore(from) || ChronoUnit.DAYS.between(from, to) > 1826) {
            throw new AppException(ErrorCode.INVALID_DATE_RANGE, "Chọn khoảng ngày hợp lệ, tối đa 5 năm");
        }
        dipLe = clean(dipLe, 40);
        utmSource = clean(utmSource, 50);
        if (utmSource != null) utmSource = utmSource.toLowerCase(Locale.ROOT);
        tinhThanh = clean(tinhThanh, 80);
        if (nhomCombo != null && nhomCombo <= 0) {
            throw AppException.forField(ErrorCode.VALIDATION_ERROR, "nhomCombo", "Danh mục không hợp lệ");
        }
    }

    private static String clean(String value, int max) {
        if (value == null || value.isBlank()) return null;
        String text = value.strip();
        if (text.length() > max || text.chars().anyMatch(Character::isISOControl)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Bộ lọc không hợp lệ");
        }
        return text;
    }

    public LocalDateTime start() { return from.atStartOfDay(); }
    public LocalDateTime end() { return to.plusDays(1).atStartOfDay(); }
}
