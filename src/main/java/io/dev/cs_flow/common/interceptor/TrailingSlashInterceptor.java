package io.dev.cs_flow.common.interceptor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * 끝에 슬래시가 붙은 주소를 슬래시 없는 주소로 301 리다이렉트하는 인터셉터.
 * <p>
 * Spring 6 부터 {@code /arch/von-neumann/} 는 {@code /arch/von-neumann} 과 맞지 않아 404 가 된다.
 * 외부 링크가 끝 슬래시로 걸려도 정식 주소로 모이게 한다. 슬래시를 뗀 경로가 {@code //} 나 {@code /\} 로
 * 시작하면 브라우저가 다른 사이트 주소로 읽으므로 보내지 않는다.
 * </p>
 */
@Component
public class TrailingSlashInterceptor implements HandlerInterceptor {

    /**
     * GET · HEAD 요청의 경로가 슬래시로 끝나면 끝 슬래시를 떼고 쿼리를 붙여 301 로 보낸다.
     *
     * @param request  현재 HTTP 요청
     * @param response 현재 HTTP 응답
     * @param handler  실행될 핸들러
     * @return 리다이렉트했으면 false, 아니면 true
     */
    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        String method = request.getMethod();
        String uri = request.getRequestURI();

        if (!("GET".equals(method) || "HEAD".equals(method)) || uri.length() < 2 || !uri.endsWith("/")) {
            return true;
        }

        String path = uri.replaceAll("/+$", "");

        if (path.isEmpty() || path.startsWith("//") || path.startsWith("/\\")) {
            return true;
        }

        String query = request.getQueryString();
        response.setStatus(HttpServletResponse.SC_MOVED_PERMANENTLY);
        response.setHeader("Location", query == null ? path : path + "?" + query);
        return false;
    }
}