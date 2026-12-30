package vn.quatangviet.backend.controller.admin;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

import static vn.quatangviet.backend.model.dto.common.ApiResponse.ok;

@RestController
@RequestMapping(value = "/api/v1/admin", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "BearerAuth")
public class AdminController {

    @Operation(tags = "Quản trị", summary = "Kiểm tra quyền quản trị",
        description = "Dùng tài khoản quản trị để kiểm tra quyền truy cập.")
    @ApiResponse(responseCode = "200", description = "Có quyền quản trị", useReturnTypeSchema = true,
        content = @Content(examples = @ExampleObject(value = """
            {"success":true,"data":{"status":"ADMIN_OK"},"message":"Bạn có quyền quản trị"}
            """)))
    @ApiResponse(responseCode = "401", ref = "#/components/responses/Unauthorized")
    @ApiResponse(responseCode = "403", ref = "#/components/responses/Forbidden")
    @ApiResponse(responseCode = "500", ref = "#/components/responses/ServerError")
    @GetMapping("/ping")
    @PreAuthorize("hasRole('ADMIN')")
    public vn.quatangviet.backend.model.dto.common.ApiResponse<Map<String, String>> adminPing() {
        return ok(Map.of("status", "ADMIN_OK"), "Bạn có quyền quản trị");
    }
}
