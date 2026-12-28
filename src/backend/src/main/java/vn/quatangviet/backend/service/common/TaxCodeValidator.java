package vn.quatangviet.backend.service.common;

import java.util.regex.Pattern;

public final class TaxCodeValidator {

    private static final Pattern TAX_CODE_PATTERN = Pattern.compile("[0-9]{10}(-[0-9]{3})?");

    private TaxCodeValidator() {
    }

    public static boolean isValid(String taxCode) {
        if (taxCode == null || taxCode.isBlank()) {
            return false;
        }
        return TAX_CODE_PATTERN.matcher(taxCode.trim()).matches();
    }
}
