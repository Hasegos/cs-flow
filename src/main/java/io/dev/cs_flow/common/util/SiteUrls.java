package io.dev.cs_flow.common.util;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 사이트 절대 주소와 JSON-LD 의 사이트 운영 주체를 만드는 유틸.
 */
public final class SiteUrls {

    public static final String BASE = "https://csflow.kr";

    /**
     * 인스턴스 생성을 막는다.
     */
    private SiteUrls() {
    }

    /**
     * JSON-LD 에 넣을 사이트 운영 주체(Organization)를 만든다. 키 순서가 매번 같도록 순서 있는 맵을 쓴다.
     * {@code @id} 는 head 조각의 Organization 블록과 같아 검색 엔진이 같은 주체로 묶는다.
     *
     * @return {@code @type} · {@code @id} · {@code name} · {@code url} 을 담은 맵
     */
    public static Map<String, Object> organization() {
        Map<String, Object> org = new LinkedHashMap<>();
        org.put("@type", "Organization");
        org.put("@id", BASE + "/#organization");
        org.put("name", "CS Flow");
        org.put("url", BASE);
        return org;
    }
}