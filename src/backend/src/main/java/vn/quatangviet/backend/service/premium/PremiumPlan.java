package vn.quatangviet.backend.service.premium;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

public final class PremiumPlan {

    public static final BigDecimal PRICE = BigDecimal.valueOf(99000);
    public static final BigDecimal PER_BOX = BigDecimal.valueOf(20000);
    public static final int DAYS = 30;
    public static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private PremiumPlan() {}

    public static LocalDateTime now() {
        return LocalDateTime.now(ZONE).truncatedTo(ChronoUnit.MICROS);
    }

    public static int favoriteLimit(boolean active) {
        return active ? 50 : 5;
    }

    public static BigDecimal designFee(boolean premium) {
        return premium ? PER_BOX : BigDecimal.ZERO;
    }
}
