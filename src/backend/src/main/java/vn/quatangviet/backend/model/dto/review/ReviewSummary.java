package vn.quatangviet.backend.model.dto.review;

public interface ReviewSummary {
    long getTotal();
    Double getAverageStars();
    long getLowRatings();
}
