package io.dev.cs_flow.common.util;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 사이트 절대 주소, 링크용 쿼리 문자열, JSON-LD 의 사이트 운영 주체를 만드는 유틸.
 */
public final class SiteUrls {

    public static final String BASE = "https://csflow.kr";

    /**
     * 인스턴스 생성을 막는다.
     */
    private SiteUrls() {
    }

    /**
     * 링크 뒤에 붙일 "&name=value" 문자열을 만든다. 값이 null이면 빈 문자열을 반환한다.
     *
     * @param name  쿼리 파라미터 이름
     * @param value 쿼리 파라미터 값, null이면 붙이지 않는다
     * @return {@code &name=value} 문자열(값은 UTF-8로 URL 인코딩), 값이 null이면 빈 문자열
     */
    public static String queryParam(String name, String value) {
        if (value == null) {
            return "";
        }
        return "&" + name + "=" + URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    /**
     * JSON-LD 에 넣을 사이트 운영 주체(Organization)를 만든다. 키 순서가 매번 같도록 순서 있는 맵을 쓴다.
     *
     * @return {@code @type} · {@code name} · {@code url} 을 담은 맵
     */
    public static Map<String, Object> organization() {
        Map<String, Object> org = new LinkedHashMap<>();
        org.put("@type", "Organization");
        org.put("name", "CS Flow");
        org.put("url", BASE);
        return org;
    }
}