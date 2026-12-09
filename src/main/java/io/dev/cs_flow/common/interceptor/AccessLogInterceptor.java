package io.dev.cs_flow.common.interceptor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * 사용자 접근 로그를 기록하는 인터셉터.
 * Cloudflare CF-Connecting-IP 헤더로 실제 사용자 IP를 추적한다.
 */
@Slf4j(topic = "ACCESS")
@Component
public class AccessLogInterceptor implements HandlerInterceptor {

    private static final int MAX_UA_LENGTH = 200;

    /**
     * HTTP 요청 전처리 단계에서 사용자 접근 정보를 로그에 기록한다.
     * <p>
     * Cloudflare 프록시 환경에서 실제 사용자 IP를 추출하기 위해
     * {@code CF-Connecting-IP} → {@code RemoteAddr} 순서로 확인한다.
     * User-Agent 는 줄바꿈 · 탭을 {@code _} 로 바꾸고 200자로 자른다.
     * </p>
     *
     * @param request  HTTP 요청 객체
     * @param response HTTP 응답 객체
     * @param handler  실행될 핸들러
     * @return 항상 {@code true}
     */
    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        String ip = request.getHeader("CF-Connecting-IP");
        if (ip == null || ip.isBlank()) {
            ip = request.getRemoteAddr();
        }

        String ua = request.getHeader("User-Agent");
        if (ua == null) {
            ua = "unknown";
        } else {
            ua = ua.replaceAll("[\r\n\t]", "_");
            ua = ua.substring(0, Math.min(ua.length(), MAX_UA_LENGTH));
        }

        log.info("IP={} METHOD={} URI={} UA={}", ip, request.getMethod(), request.getRequestURI(), ua);
        return true;
    }
}