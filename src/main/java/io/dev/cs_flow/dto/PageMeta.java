package io.dev.cs_flow.dto;

import io.dev.cs_flow.common.util.SiteUrls;

/**
 * 페이지 head 에 쓰는 메타 정보. 값이 null 이면 head 조각({@code fragments/head})이 기본값을 쓴다.
 *
 * @param title        제목 (og · twitter 제목에도 쓴다)
 * @param description  설명
 * @param canonicalUrl 정식 주소 (절대 URL)
 * @param ogImage      링크 미리보기 이미지 절대 URL
 * @param breadcrumbLd 빵부스러기 JSON-LD
 * @param ldJson       본문 JSON-LD (토픽 · 에러 항목)
 * @param noindex      검색 색인에서 뺄지
 */
public record PageMeta(String title, String description, String canonicalUrl, String ogImage,
                       String breadcrumbLd, String ldJson, boolean noindex) {

    /**
     * 문구가 고정된 페이지의 메타를 만든다.
     *
     * @param path        사이트 안 경로 ({@code /about} 처럼 슬래시로 시작)
     * @param title       제목, 기본값을 쓰면 null
     * @param description 설명, 기본값을 쓰면 null
     * @param noindex     검색 색인에서 뺄지
     * @return 페이지 메타
     */
    public static PageMeta of(String path, String title, String description, boolean noindex) {
        return new PageMeta(title, description, SiteUrls.BASE + path, null, null, null, noindex);
    }
}