package io.dev.cs_flow.common.util;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * 메모리 검색의 검색어 정규화 · 부분 일치 유틸.
 * <p>
 * 토픽 검색과 에러 사전 검색이 같은 정규화 규칙(소문자, 공백 제거, 부분 일치)을 쓰도록 한 곳에 둔다.
 * </p>
 */
public final class SearchPatterns {

    private static final Pattern WHITESPACE = Pattern.compile("\\s+");

    /**
     * 인스턴스 생성을 막는다.
     */
    private SearchPatterns() {
    }

    /**
     * 메모리 검색용으로 검색어를 소문자 · 공백 제거 형태로 정규화한다.
     *
     * @param query 사용자가 입력한 검색어, 없으면 null
     * @return 소문자이고 공백이 없는 검색어, null이면 null(조건 없음)
     */
    public static String normalizeQuery(String query) {
        return query == null ? null : WHITESPACE.matcher(query.toLowerCase(Locale.ROOT)).replaceAll("");
    }

    /**
     * 텍스트를 소문자로 바꾸고 공백(스페이스 · 탭 · 줄바꿈)을 뺀 값에 정규화된 검색어가 들어 있는지 본다.
     *
     * @param text            검색 대상 텍스트
     * @param normalizedQuery {@link #normalizeQuery}로 만든 검색어
     * @return 부분 일치하면 true
     */
    public static boolean contains(String text, String normalizedQuery) {
        return text != null && WHITESPACE.matcher(text.toLowerCase(Locale.ROOT)).replaceAll("").contains(normalizedQuery);
    }
}