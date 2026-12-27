package vn.quatangviet.backend.model.dto.campaign;


import vn.quatangviet.backend.model.dto.catalog.ProductSummaryResponse;
import java.util.List;

public record CampaignDetailResponse(
        ActiveCampaignResponse chiTietChienDich,
        List<ProductSummaryResponse> danhSachHopQua,
        List<CampaignVoucherSummary> danhSachVoucher) {
}
