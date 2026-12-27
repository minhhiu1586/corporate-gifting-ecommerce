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
import vn.quatangviet.backend.security.ClientIpResolver;
import vn.quatangviet.backend.service.design.GreetingService;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/greetings", produces = MediaType.APPLICATION_JSON_VALUE)
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class GreetingController {

    private final GreetingService greetingService;
    private final ClientIpResolver clientIpResolver;

    public GreetingController(
            GreetingService greetingService,
            ClientIpResolver clientIpResolver) {
        this.greetingService = greetingService;
        this.clientIpResolver = clientIpResolver;
    }

    @Operation(tags = "Canvas Studio và Mã QR", summary = "Xem lời chúc cá nhân hóa qua mã QR",
        description = "Trả về nội dung lời chúc, video, ảnh thiệp và trạng thái kích hoạt của mã QR.")
    @ApiResponse(responseCode = "200", description = "Tải lời chúc thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @GetMapping("/{code}")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<GreetingDetailResponse> getGreeting(
            @PathVariable String code) {
        return ok(greetingService.getGreeting(code), "Đã tải lời chúc cá nhân hóa");
    }

    @Operation(tags = "Canvas Studio và Mã QR", summary = "Ghi nhận lượt quét mã QR chống spam",
        description = "Lưu lượt quét QR kèm IP băm SHA-256, gắn cờ nghi ngờ spam hoặc chặn 429 khi vượt ngưỡng.")
    @ApiResponse(responseCode = "201", description = "Ghi nhận lượt quét thành công", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "404", ref = "#/components/responses/NotFound")
    @PostMapping("/{code}/scan")
    @ResponseStatus(HttpStatus.CREATED)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<QrScanResponse> recordScan(
            @PathVariable String code,
            @Valid @RequestBody(required = false) QrScanRequest request,
            @RequestHeader(value = "User-Agent", required = false) String userAgent,
            HttpServletRequest httpRequest) {
        QrScanResponse response = greetingService.recordScan(
                code, request, clientIpResolver.resolve(httpRequest), userAgent);
        return ok(response, "Đã ghi nhận lượt quét mã QR");
    }
}
