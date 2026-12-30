package vn.quatangviet.backend.service.design;

import java.net.URI;
import java.net.URISyntaxException;

final class VideoLink {

    private VideoLink() {}

    static boolean isValid(String value) {
        if (value == null || value.isBlank()) {
            return false;
        }
        try {
            URI uri = new URI(value);
            return "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null
                    && uri.getUserInfo() == null && uri.getPort() != 0 && uri.getPort() <= 65535;
        } catch (URISyntaxException ex) {
            return false;
        }
    }
}
