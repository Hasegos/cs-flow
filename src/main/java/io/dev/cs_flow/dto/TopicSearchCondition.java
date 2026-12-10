package io.dev.cs_flow.dto;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * 토픽 목록 검색 조건.
 * <p>
 * 생성 시점에 입력값을 정규화한다: 앞뒤 공백 제거, 빈 값은 null(조건 없음), 최대 {@value #MAX_LENGTH}자로 자름.
 * 따라서 이 record를 받는 쪽은 이미 정리된 값만 다룬다.
 * </p>
 *
 * @param query 제목·태그·영문 이름 검색어, 없으면 null
 * @param tag   태그 필터, 없으면 null
 */
public record TopicSearchCondition(String query, String tag) {

    public static final int MAX_LENGTH = 50;

    /**
     * 검색어와 태그를 정규화한다. 앞뒤 공백을 지우고 빈 값은 null로 바꾸며 최대 길이로 자른다.
     */
    public TopicSearchCondition {
        query = normalize(query);
        tag = normalize(tag);
    }

    /**
     * 검색어 또는 태그 조건이 하나라도 있는지 여부.
     *
     * @return 조건이 있으면 true
     */
    public boolean isFiltered() {
        return query != null || tag != null;
    }

    /**
     * 링크 뒤에 붙일 검색어 쿼리 문자열.
     *
     * @return {@code &q=검색어}, 검색어가 없으면 빈 문자열
     */
    public String queryParam() {
        return param("q", query);
    }

    /**
     * 링크 뒤에 붙일 검색어 · 태그 쿼리 문자열.
     *
     * @return {@code &q=검색어&tag=태그} 중 값이 있는 것만, 없으면 빈 문자열
     */
    public String filterParams() {
        return param("q", query) + param("tag", tag);
    }

    /**
     * {@code &name=value} 문자열을 만든다. 값은 UTF-8 로 URL 인코딩한다.
     *
     * @param name  쿼리 파라미터 이름
     * @param value 값, null 이면 붙이지 않는다
     * @return {@code &name=value}, 값이 null 이면 빈 문자열
     */
    private static String param(String name, String value) {
        return value == null ? "" : "&" + name + "=" + URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    /**
     * 문자열 하나를 정규화한다.
     *
     * @param value 입력 값
     * @return 공백을 지우고 최대 길이로 자른 값, 비어 있으면 null
     */
    private static String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.strip();
        if (trimmed.isEmpty()) {
            return null;
        }
        return trimmed.length() > MAX_LENGTH ? trimmed.substring(0, MAX_LENGTH) : trimmed;
    }
}