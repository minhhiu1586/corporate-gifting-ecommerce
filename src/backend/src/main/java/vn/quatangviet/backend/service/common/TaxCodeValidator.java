package vn.quatangviet.backend.service.common;

import java.util.regex.Pattern;

public final class TaxCodeValidator {

    private static final Pattern TAX_CODE_PATTERN = Pattern.compile("[0-9]{10}(-[0-9]{3})?");

    private TaxCodeValidator() {
    }

    public static String normalize(String value) {
        String code = value == null ? null : value.strip();
        if (code != null && code.matches("[0-9]{13}")) {
            return code.substring(0, 10) + "-" + code.substring(10);
        }
        return code;
    }

    public static boolean isValid(String taxCode) {
        return taxCode != null && TAX_CODE_PATTERN.matcher(normalize(taxCode)).matches();
    }
}
