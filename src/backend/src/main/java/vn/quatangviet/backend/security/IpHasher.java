package vn.quatangviet.backend.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

public final class IpHasher {

    private IpHasher() {}

    public static String hash(String ip) {
        try {
            var digest = MessageDigest.getInstance("SHA-256");
            var bytes = (ip == null ? "unknown" : ip).getBytes(StandardCharsets.UTF_8);
            return HexFormat.of().formatHex(digest.digest(bytes));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
