package vn.quatangviet.backend.service.design;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.design.MediaUploadResponse;

import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MediaUploadServiceTest {

    private static final byte[] PNG_HEADER = new byte[]{
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00
    };

    @TempDir
    Path tempDir;

    @Test
    void uploadImage_validPngWithoutCloudinary_savesLocally() {
        MediaUploadService service = new MediaUploadService("", "", "", tempDir.toString());
        MockMultipartFile file = new MockMultipartFile("file", "logo.png", "image/png", PNG_HEADER);

        MediaUploadResponse response = service.uploadImage(file, "logo");

        assertTrue(response.url().startsWith("/api/v1/uploads/files/logo/"));
        assertTrue(response.publicId().startsWith("local/logo/"));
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
