package io.dev.cs_flow.dto;

import java.time.LocalDate;

/**
 * 일상 속 CS 화면 한 편 (목록 · 홈 카드 · 검색 정보 · 사이트맵).
 *
 * @param slug        주소와 템플릿 이름에 쓰는 영문 식별자
 * @param title       목록과 홈 카드에 보일 질문
 * @param summary     목록에 보일 한 줄 설명
 * @param pageTitle   문서 제목
 * @param description 검색 설명
 * @param updatedOn   마지막 수정일
 */
public record LifeInfo(String slug, String title, String summary, String pageTitle, String description,
                       LocalDate updatedOn) {

    /**
     * 화면 주소를 반환한다.
     *
     * @return {@code /life/{slug}}
     */
    public String path() {
        return "/life/" + slug;
    }
}