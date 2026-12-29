package vn.quatangviet.backend.service.design;

import org.springframework.stereotype.Component;

@Component
public class HtmlSanitizer {

    public String clean(String input) {
        if (input == null) {
            return null;
        }
        String withoutScripts = input.replaceAll("(?is)<script[^>]*>.*?</script>", "");
        String withoutTags = withoutScripts.replaceAll("<[^>]*>", "");
        String trimmed = withoutTags.strip();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
