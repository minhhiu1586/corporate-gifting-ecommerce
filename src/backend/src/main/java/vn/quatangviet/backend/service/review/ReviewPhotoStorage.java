package vn.quatangviet.backend.service.review;

import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import vn.quatangviet.backend.model.dto.review.ReviewPhoto;
import vn.quatangviet.backend.repository.review.AnhDanhGiaRepository;
import vn.quatangviet.backend.service.design.MediaUploadService;
import java.time.LocalDateTime;

@Service
public class ReviewPhotoStorage {
    private final ReviewPhotoService service;
    private final MediaUploadService media;
    private final AnhDanhGiaRepository photos;

    public ReviewPhotoStorage(ReviewPhotoService service, MediaUploadService media, AnhDanhGiaRepository photos) {
        this.service = service;
        this.media = media;
        this.photos = photos;
    }

    public ReviewPhoto upload(Long user, String code, Long product, Long oldId, MultipartFile file) {
        media.validateReviewPhoto(file);
        var staged = service.stage(user, code, product, oldId);
        String url = media.uploadReviewPhoto(file, staged.getPublicId());
        return service.publish(user, code, product, oldId, staged.getMaAnh(), url);
    }

    @Scheduled(fixedDelay = 300000)
    public void cleanup() {
        for (var photo : photos.findTop50ByXoaLucLessThanEqualOrderByXoaLucAsc(LocalDateTime.now())) {
            try {
                media.destroyReviewPhoto(photo.getPublicId());
                photos.deleteById(photo.getMaAnh());
            } catch (RuntimeException ex) {
                LoggerFactory.getLogger(ReviewPhotoStorage.class).warn("Chưa xóa được ảnh đánh giá {}", photo.getMaAnh());
            }
        }
    }
}
