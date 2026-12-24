package vn.quatangviet.backend.model.entity;

public enum TrangThaiDon {
    PENDING,
    PAID,
    PREPARING,
    SHIPPING,
    DELIVERED,
    CANCELLED;

    public boolean choPhepKhachTuHuy() {
        return this == PENDING || this == PAID;
    }
}
