package vn.quatangviet.backend.model.dto.common;

public final class PhoneNumber {

    public static final String PATTERN = "^(\\+[1-9][0-9]{6,13}|0[35789][0-9]{8})$";

    private PhoneNumber() {}

    public static String withoutSpaces(String value) {
        return value == null ? null : value.replaceAll("(?U)\\s+", "");
    }
}
