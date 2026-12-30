package vn.quatangviet.backend.service.review;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.quatangviet.backend.exception.AppException;
import vn.quatangviet.backend.exception.ErrorCode;
import vn.quatangviet.backend.model.dto.review.ReviewPhoto;
import vn.quatangviet.backend.model.entity.AnhDanhGia;
import vn.quatangviet.backend.model.entity.DanhGiaHopQua;
import vn.quatangviet.backend.repository.review.AnhDanhGiaRepository;
import vn.quatangviet.backend.repository.review.DanhGiaHopQuaRepository;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
@Transactional
public class ReviewPhotoService {
    private final ReviewService access;
    private final DanhGiaHopQuaRepository reviews;
    private final AnhDanhGiaRepository photos;

    public ReviewPhotoService(ReviewService access, DanhGiaHopQuaRepository reviews, AnhDanhGiaRepository photos) {
        this.access = access;
        this.reviews = reviews;
        this.photos = photos;
    }

    public AnhDanhGia stage(Long user, String code, Long product, Long oldId) {
        var review = locked(user, code, product);
        checkTarget(review, oldId);
        return photos.save(new AnhDanhGia(review, "quatangviet/reviews/" + UUID.randomUUID()));
    }

    public ReviewPhoto publish(Long user, String code, Long product, Long oldId, Long stagedId, String url) {
        var review = locked(user, code, product);
        var old = checkTarget(review, oldId);
        var staged = photos.findByMaAnhAndDanhGia(stagedId, review)
                .filter(photo -> photo.getXoaLuc() != null && photo.getXoaLuc().isAfter(LocalDateTime.now()))
                .orElseThrow(() -> new AppException(ErrorCode.UPLOAD_FAILED));
        if (old != null) old.retire();
        staged.publish(url);
        return new ReviewPhoto(stagedId, url);
    }

    public void remove(Long user, String code, Long product, Long id) {
        checkTarget(locked(user, code, product), id).retire();
    }

    private DanhGiaHopQua locked(Long user, String code, Long product) {
        var order = access.deliveredOrder(user, code);
        return reviews.findLockedByDonHang_MaDonHangAndHopQua_MaHopQua(order.getMaDonHang(), product)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_FOUND));
    }

    private AnhDanhGia checkTarget(DanhGiaHopQua review, Long id) {
        if (id != null) {
            return review.getPhotos().stream().filter(photo -> id.equals(photo.getMaAnh())).findFirst()
                    .orElseThrow(() -> new AppException(ErrorCode.REVIEW_PHOTO_NOT_FOUND));
        }
        if (review.getPhotos().size() >= 5) throw new AppException(ErrorCode.REVIEW_PHOTO_LIMIT);
        return null;
    }
}
