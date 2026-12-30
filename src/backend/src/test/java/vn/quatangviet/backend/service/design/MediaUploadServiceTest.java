package vn.quatangviet.backend.service.design;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;

import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.http.MediaType;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertFalse;

class MediaUploadServiceTest {

    private static final byte[] PNG_HEADER = new byte[]{
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00
    };

    @Test
    void reviewOperationsUseDedicatedCloudinaryPaths() {
        var builder = RestClient.builder();
        var server = MockRestServiceServer.bindTo(builder).build();
        var service = new MediaUploadService("demo", "test", "test", "", builder.build());
        String id = "quatangviet/reviews/demo";
        String base = "https://api.cloudinary.com/v1_1/demo/image/";
        server.expect(requestTo(base + "upload")).andRespond(withSuccess("""
                {"public_id":"quatangviet/reviews/demo","secure_url":"https://example.org/photo.png"}
                """, MediaType.APPLICATION_JSON));
        server.expect(requestTo(base + "destroy")).andRespond(withSuccess("""
                {"result":"not found"}
                """, MediaType.APPLICATION_JSON));
        assertEquals("https://example.org/photo.png",
                service.uploadReviewPhoto(new MockMultipartFile("file", PNG_HEADER), id));
        assertThrows(AppException.class, () -> service.destroyReviewPhoto("quatangviet/logo/demo"));
        service.destroyReviewPhoto(id);
        server.verify();
    }

    @TempDir
    Path tempDir;

    @Test
    void uploadImage_withoutCloudinary_rejectsUploadWithoutWritingFile() {
        MediaUploadService service = new MediaUploadService("", "", "", tempDir.toString());
        MockMultipartFile file = new MockMultipartFile("file", "logo.png", "image/png", PNG_HEADER);

        AppException ex = assertThrows(AppException.class, () -> service.uploadImage(file, "logo"));

        assertEquals(ErrorCode.UPLOAD_UNAVAILABLE, ex.getErrorCode());
        assertFalse(Files.exists(tempDir.resolve("logo")));
    }

    @Test
    void uploadImage_invalidFolder_throwsBadRequest() {
        MediaUploadService service = new MediaUploadService("", "", "", tempDir.toString());
        MockMultipartFile file = new MockMultipartFile("file", "logo.png", "image/png", PNG_HEADER);

        AppException ex = assertThrows(AppException.class, () -> service.uploadImage(file, "../etc"));
        assertEquals(ErrorCode.INVALID_UPLOAD_FOLDER, ex.getErrorCode());
    }

    @Test
    void uploadImage_nonImageContent_throwsBadRequest() {
        MediaUploadService service = new MediaUploadService("", "", "", tempDir.toString());
        MockMultipartFile file = new MockMultipartFile(
                "file", "fake.png", "image/png", "not-a-real-image".getBytes());

        AppException ex = assertThrows(AppException.class, () -> service.uploadImage(file, "signature"));
        assertEquals(ErrorCode.INVALID_UPLOAD_FILE, ex.getErrorCode());
    }
}
