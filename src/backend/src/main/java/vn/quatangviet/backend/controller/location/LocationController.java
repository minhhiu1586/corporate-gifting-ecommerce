package vn.quatangviet.backend.controller.location;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.quatangviet.backend.model.dto.location.ProvinceResponse;
import vn.quatangviet.backend.model.dto.location.WardResponse;
import vn.quatangviet.backend.service.location.LocationService;

import java.util.List;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@Tag(name = "Địa chỉ giao hàng")
@RequestMapping(value = "/api/v1/locations/provinces", produces = MediaType.APPLICATION_JSON_VALUE)
@ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
public class LocationController {

    private final LocationService locations;

    public LocationController(LocationService locations) {
        this.locations = locations;
    }

    @GetMapping
    @Operation(summary = "Lấy danh sách tỉnh, thành phố")
    @ApiResponse(responseCode = "200", description = "Danh sách tỉnh, thành phố", useReturnTypeSchema = true)
    public vn.quatangviet.backend.model.dto.common.ApiResponse<List<ProvinceResponse>> getProvinces() {
        return ok(locations.getProvinces(), "Đã tải danh sách tỉnh, thành phố");
    }

    @GetMapping("/{code}/wards")
    @Operation(summary = "Lấy danh sách phường, xã, đặc khu theo tỉnh")
    @ApiResponse(responseCode = "200", description = "Danh sách phường, xã, đặc khu", useReturnTypeSchema = true)
    @ApiResponse(responseCode = "400", description = "Mã tỉnh phải gồm hai chữ số")
    @ApiResponse(responseCode = "404", description = "Không tìm thấy tỉnh, thành phố này")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<List<WardResponse>> getWards(
            @Parameter(description = "Mã tỉnh gồm hai chữ số", example = "01") @PathVariable String code) {
        return ok(locations.getWards(code), "Đã tải danh sách phường, xã, đặc khu");
    }
}
