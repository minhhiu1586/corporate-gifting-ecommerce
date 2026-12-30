package vn.quatangviet.backend.controller.design;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.design.GreetingDetailResponse;
import vn.quatangviet.backend.model.dto.design.QrScanRequest;
import vn.quatangviet.backend.model.dto.design.QrScanResponse;
import vn.quatangviet.backend.service.design.GreetingService;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/greetings", produces = MediaType.APPLICATION_JSON_VALUE)
@ApiResponse(responseCode = "404", ref = "#/components/responses/GreetingUnavailable")
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class GreetingController {

    private final GreetingService greetingService;

    public GreetingController(GreetingService greetingService) {
        this.greetingService = greetingService;
    }

    @Operation(tags = "Canvas Studio và Mã QR", summary = "Xem lời chúc cá nhân hóa qua mã QR",
        description = "Chỉ hiển thị thiệp đã kích hoạt cho đơn đã thanh toán và chưa hủy.")
    @ApiResponse(responseCode = "200", description = "Tải lời chúc thành công", useReturnTypeSchema = true)
    @GetMapping("/{code}")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<GreetingDetailResponse> getGreeting(
            @PathVariable String code) {
        return ok(greetingService.getGreeting(code), "Đã tải lời chúc cá nhân hóa");
    }

    @Operation(tags = "Canvas Studio và Mã QR", summary = "Ghi nhận lượt quét mã QR",
        description = "Với cùng IP và mã QR, từ lượt 11 trong 5 phút trả nghiNgoSpam = true. "
                + "Chỉ ghi tối đa 30 lượt trong 1 phút. Khi gặp 429, vẫn hiển thị thiệp đã mở.")
    @ApiResponse(responseCode = "201", description = "Ghi nhận lượt quét thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "429", description = "Đã ghi đủ 30 lượt trong một phút")
    @PostMapping("/{code}/scan")
    @ResponseStatus(HttpStatus.CREATED)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<QrScanResponse> recordScan(
            @PathVariable String code,
            @Valid @RequestBody(required = false) QrScanRequest request,
            @RequestHeader(value = "User-Agent", required = false) String userAgent,
            HttpServletRequest httpRequest) {
        QrScanResponse response = greetingService.recordScan(
                code, request, httpRequest.getRemoteAddr(), userAgent);
        return ok(response, "Đã ghi nhận lượt quét mã QR");
    }
}
