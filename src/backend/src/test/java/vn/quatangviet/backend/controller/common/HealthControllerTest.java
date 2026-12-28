package vn.quatangviet.backend.controller.common;

import org.junit.jupiter.api.Test;
import vn.quatangviet.backend.model.dto.common.ApiResponse;
import vn.quatangviet.backend.model.dto.common.HealthStatusResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class HealthControllerTest {

    @Test
    void checkHealth_returnsUpStatus() {
        HealthController controller = new HealthController();

        ApiResponse<HealthStatusResponse> response = controller.checkHealth();

        assertTrue(response.success());
        assertNotNull(response.data());
        assertEquals("UP", response.data().status());
        assertEquals("quatangviet-backend", response.data().service());
        assertNotNull(response.data().timestamp());
    }
}
