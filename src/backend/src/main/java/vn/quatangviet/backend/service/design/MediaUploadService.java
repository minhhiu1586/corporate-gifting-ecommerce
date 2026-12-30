package vn.quatangviet.backend.service.design;

import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.design.MediaUploadResponse;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Set;

@Service
public class MediaUploadService {

    private static final Logger log = LoggerFactory.getLogger(MediaUploadService.class);
    private static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_FOLDERS = Set.of("logo", "signature", "preview");
    private static final String SAFE_FILENAME_REGEX = "^[a-zA-Z0-9._-]+$";

    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;
    private final Path localBaseDir;
    private final RestClient restClient;

    @org.springframework.beans.factory.annotation.Autowired
    public MediaUploadService(
            @Value("${app.cloudinary.cloud-name:}") String cloudName,
            @Value("${app.cloudinary.api-key:}") String apiKey,
            @Value("${app.cloudinary.api-secret:}") String apiSecret,
            @Value("${app.upload.local-dir:}") String localDir) {
        this(cloudName, apiKey, apiSecret, localDir, RestClient.create());
    }

    MediaUploadService(String cloudName, String apiKey, String apiSecret, String localDir, RestClient client) {
        this.cloudName = cloudName == null ? "" : cloudName.trim();
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.apiSecret = apiSecret == null ? "" : apiSecret.trim();
        this.localBaseDir = localDir == null || localDir.isBlank() ? null : Path.of(localDir).toAbsolutePath().normalize();
        this.restClient = client;
    }

    public MediaUploadResponse uploadImage(MultipartFile file, String folder) {
        String normalizedFolder = validateFolder(folder);
        byte[] bytes = validateAndReadBytes(file);
        String extension = detectImageExtension(bytes);

        if (!isCloudinaryConfigured()) {
            throw new AppException(ErrorCode.UPLOAD_UNAVAILABLE);
        }
        return uploadToCloudinary(bytes, normalizedFolder, extension, null);
    }

    public byte[] loadLocalFile(String folder, String filename) {
        String normalizedFolder = validateFolder(folder);
        if (localBaseDir == null || filename == null || !filename.matches(SAFE_FILENAME_REGEX)) {
            throw new AppException(ErrorCode.NOT_FOUND);
        }
        Path target = localBaseDir.resolve(normalizedFolder).resolve(filename).normalize();
        if (!target.startsWith(localBaseDir) || !Files.isRegularFile(target)) {
            throw new AppException(ErrorCode.NOT_FOUND);
        }
        try {
            return Files.readAllBytes(target);
        } catch (IOException ex) {
            throw new AppException(ErrorCode.NOT_FOUND);
        }
    }

    public MediaType resolveMediaType(String filename) {
        if (filename != null && filename.toLowerCase(Locale.ROOT).endsWith(".png")) {
            return MediaType.IMAGE_PNG;
        }
        return MediaType.IMAGE_JPEG;
    }

    private String validateFolder(String folder) {
        if (folder == null || folder.isBlank()) {
            throw new AppException(ErrorCode.INVALID_UPLOAD_FOLDER);
        }
        String normalized = folder.trim().toLowerCase(Locale.ROOT);
        if (!ALLOWED_FOLDERS.contains(normalized)) {
            throw new AppException(ErrorCode.INVALID_UPLOAD_FOLDER);
        }
        return normalized;
    }

    private byte[] validateAndReadBytes(MultipartFile file) {
        if (file == null || file.isEmpty() || file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new AppException(ErrorCode.INVALID_UPLOAD_FILE);
        }
        try {
            return file.getBytes();
        } catch (IOException ex) {
            throw new AppException(ErrorCode.UPLOAD_FAILED);
        }
    }

    private String detectImageExtension(byte[] bytes) {
        if (isPng(bytes)) {
            return "png";
        }
        if (isJpeg(bytes)) {
            return "jpg";
        }
        throw new AppException(ErrorCode.INVALID_UPLOAD_FILE);
    }

    private boolean isPng(byte[] bytes) {
        return bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47;
    }

    private boolean isJpeg(byte[] bytes) {
        return bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF;
    }

    private boolean isCloudinaryConfigured() {
        return !cloudName.isBlank() && !apiKey.isBlank() && !apiSecret.isBlank();
    }

    public void validateReviewPhoto(MultipartFile file) {
        byte[] bytes = validateAndReadBytes(file);
        detectImageExtension(bytes);
        try (var input = new javax.imageio.stream.MemoryCacheImageInputStream(new java.io.ByteArrayInputStream(bytes))) {
            var readers = javax.imageio.ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw new AppException(ErrorCode.INVALID_UPLOAD_FILE);
            var reader = readers.next();
            try {
                reader.setInput(input);
                if ((long) reader.getWidth(0) * reader.getHeight(0) > 25000000L)
                    throw new AppException(ErrorCode.INVALID_UPLOAD_FILE);
                var param = reader.getDefaultReadParam();
                param.setSourceSubsampling(8, 8, 0, 0);
                reader.read(0, param);
            } finally {
                reader.dispose();
            }
        } catch (IOException | IllegalArgumentException ex) {
            throw new AppException(ErrorCode.INVALID_UPLOAD_FILE);
        }
    }

    public String uploadReviewPhoto(MultipartFile file, String id) {
        if (!isCloudinaryConfigured()) throw new AppException(ErrorCode.UPLOAD_UNAVAILABLE);
        byte[] bytes = validateAndReadBytes(file);
        var result = uploadToCloudinary(bytes, null, detectImageExtension(bytes), id);
        if (!id.equals(result.publicId()) || !result.url().startsWith("https://"))
            throw new AppException(ErrorCode.UPLOAD_FAILED);
        return result.url();
    }

    public void destroyReviewPhoto(String id) {
        if (!isCloudinaryConfigured() || !id.startsWith("quatangviet/reviews/"))
            throw new AppException(ErrorCode.UPLOAD_UNAVAILABLE);
        String timestamp = Long.toString(Instant.now().getEpochSecond());
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("api_key", apiKey);
        form.add("timestamp", timestamp);
        form.add("public_id", id);
        form.add("invalidate", "true");
        form.add("signature", sha1Hex("invalidate=true&public_id=" + id + "&timestamp=" + timestamp + apiSecret));
        var response = restClient.post().uri("https://api.cloudinary.com/v1_1/{cloudName}/image/destroy", cloudName)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form).retrieve().body(JsonNode.class);
        if (response == null || !Set.of("ok", "not found").contains(response.path("result").asText()))
            throw new AppException(ErrorCode.UPLOAD_FAILED);
    }

    private MediaUploadResponse uploadToCloudinary(byte[] bytes, String folder, String extension, String id) {
        long timestamp = Instant.now().getEpochSecond();
        String key = id == null ? "folder" : "public_id";
        String value = id == null ? "quatangviet/" + folder : id;
        String signature = sha1Hex(key + "=" + value + "&timestamp=" + timestamp + apiSecret);
        String mimeType = "png".equals(extension) ? "image/png" : "image/jpeg";
        String dataUri = "data:" + mimeType + ";base64," + Base64.getEncoder().encodeToString(bytes);

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("file", dataUri);
        form.add("api_key", apiKey);
        form.add("timestamp", String.valueOf(timestamp));
        form.add(key, value);
        form.add("signature", signature);

        try {
            JsonNode response = restClient.post()
                    .uri("https://api.cloudinary.com/v1_1/{cloudName}/image/upload", cloudName)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .body(JsonNode.class);
            if (response == null || !response.hasNonNull("secure_url") || !response.hasNonNull("public_id")) {
                throw new AppException(ErrorCode.UPLOAD_FAILED);
            }
            return new MediaUploadResponse(
                    response.get("secure_url").asText(),
                    response.get("public_id").asText()
            );
        } catch (AppException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("Không thể tải ảnh lên Cloudinary ({})", ex.getClass().getSimpleName());
            throw new AppException(ErrorCode.UPLOAD_FAILED);
        }
    }

    private String sha1Hex(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-1");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new AppException(ErrorCode.UPLOAD_FAILED);
        }
    }
}
