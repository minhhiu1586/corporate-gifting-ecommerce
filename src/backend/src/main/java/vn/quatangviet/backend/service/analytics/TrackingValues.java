package vn.quatangviet.backend.service.analytics;

import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;

import java.net.URI;
import java.util.Locale;
import java.util.Map;

final class TrackingValues {
    private TrackingValues() { }

    static AppException invalid(String field, String message) {
        return new AppException(ErrorCode.VALIDATION_ERROR, Map.of(field, message));
    }

    static String campaignValue(String value, String field, boolean lowerCase) {
        if (value == null || value.isBlank()) return null;
        String clean = value.strip();
        if (!clean.matches("[\\p{L}\\p{N}_. -]+")) {
            throw invalid(field, "UTM chỉ gồm chữ, số, khoảng trắng, dấu chấm, gạch ngang và gạch dưới");
        }
        String normalized = lowerCase ? clean.toLowerCase(Locale.ROOT) : clean;
        int maxLength = "utmCampaign".equals(field) ? 80 : 50;
        if (normalized.length() > maxLength) {
            throw invalid(field, "UTM sau chuẩn hóa không được vượt quá " + maxLength + " ký tự");
        }
        return normalized;
    }

    static String path(String value) {
        try {
            URI uri = URI.create(value);
            String path = uri.getRawPath();
            if (uri.isAbsolute() || uri.getRawAuthority() != null || path == null
                    || !path.startsWith("/") || path.startsWith("//")
                    || value.matches(".*[<>\\\\\\p{Cntrl}].*")) {
                throw new IllegalArgumentException();
            }
            // Never persist query strings/fragments that may contain tokens or personal data.
            return path;
        } catch (IllegalArgumentException ex) {
            throw invalid("duongDanTrang", "Đường dẫn phải là đường dẫn nội bộ bắt đầu bằng / và không chứa ký tự không hợp lệ");
        }
    }

    static String device(String supplied, String userAgent) {
        if (supplied != null) return supplied.toLowerCase(Locale.ROOT);
        String ua = userAgent == null ? "" : userAgent.toLowerCase(Locale.ROOT);
        if (ua.contains("ipad") || ua.contains("tablet")
                || ua.contains("android") && !ua.contains("mobile")) return "tablet";
        if (ua.contains("mobile") || ua.contains("iphone")) return "mobile";
        return "desktop";
    }
}
