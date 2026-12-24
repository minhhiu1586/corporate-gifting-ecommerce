package vn.quatangviet.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class QuaTangVietApplication {

    public static void main(String[] args) {
        SpringApplication.run(QuaTangVietApplication.class, args);
    }
}
