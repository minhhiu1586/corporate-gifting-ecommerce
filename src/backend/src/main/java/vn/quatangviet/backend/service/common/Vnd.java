package vn.quatangviet.backend.service.common;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class Vnd {

    private Vnd() {
    }

    public static BigDecimal round(BigDecimal amount) {
        return amount.setScale(0, RoundingMode.HALF_UP);
    }
}
