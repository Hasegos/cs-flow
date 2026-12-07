package io.dev.cs_flow.common.config;

import io.dev.cs_flow.common.interceptor.AccessLogInterceptor;
import io.dev.cs_flow.common.interceptor.HostValidationInterceptor;
import io.dev.cs_flow.common.interceptor.TrailingSlashInterceptor;
import io.dev.cs_flow.common.interceptor.VisitorCookieInterceptor;
import io.dev.cs_flow.common.util.SubjectSlugs;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Arrays;
import java.util.stream.Stream;

/**
 * Spring MVC 공통 설정 클래스.
 * <p>
 * 인터셉터 등록 등 웹 계층 전반에 적용되는 설정을 관리한다.
 * </p>
 */
@Configuration
@RequiredArgsConstructor
public class WebConfig implements WebMvcConfigurer {

    private static final String[] STATIC_PATHS = {"/actuator/**", "/css/**", "/js/**", "/img/**", "/favicon.ico"};

    private final AccessLogInterceptor accessLogInterceptor;
    private final HostValidationInterceptor hostValidationInterceptor;
    private final TrailingSlashInterceptor trailingSlashInterceptor;
    private final VisitorCookieInterceptor visitorCookieInterceptor;

    /**
     * 인터셉터를 Host 검증 → 접근 로그 → 끝 슬래시 리다이렉트 → 방문자 쿠키 순서로 등록한다.
     * <p>
     * 접근 로그는 Actuator · 정적 리소스를 빼고 남긴다. 방문자 쿠키는 쓰는 곳인
     * 토픽 페이지({@code /{과목}/{토픽}})와 추천 API 에만 발급한다.
     * </p>
     *
     * @param registry 인터셉터 등록 레지스트리
     */
    @Override
    public void addInterceptors(InterceptorRegistry registry) {

        registry.addInterceptor(hostValidationInterceptor)
                .addPathPatterns("/**")
                .order(1);

        registry.addInterceptor(accessLogInterceptor)
                .addPathPatterns("/**")
                .excludePathPatterns(STATIC_PATHS)
                .order(2);

        registry.addInterceptor(trailingSlashInterceptor)
                .addPathPatterns("/**")
                .order(3);

        registry.addInterceptor(visitorCookieInterceptor)
                .addPathPatterns(visitorPaths())
                .order(4);
    }

    /**
     * 방문자 쿠키가 필요한 경로를 만든다. 과목마다 토픽 페이지 경로 하나와 추천 API 경로다.
     *
     * @return 경로 패턴 배열
     */
    private static String[] visitorPaths() {
        return Stream.concat(
                Arrays.stream(SubjectSlugs.PATTERN.split("\\|")).map(s -> "/" + s + "/*"),
                Stream.of("/api/topic/*/like")
        ).toArray(String[]::new);
    }
}