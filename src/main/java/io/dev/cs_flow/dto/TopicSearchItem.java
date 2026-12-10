package io.dev.cs_flow.dto;

import java.util.List;

/**
 * 전체 검색의 정적 대체용 토픽 한 줄. 서버가 꺼져 스냅샷이 응답할 때 브라우저가 이 목록을 걸러 결과 카드를 그린다.
 *
 * @param slug        토픽 영문 식별자
 * @param title       토픽 제목
 * @param subjectSlug 과목 영문 식별자
 * @param subjectName 과목 이름
 * @param colorAccent 과목 강조 색상
 * @param tags        태그 이름 목록
 * @param searchTerms 제목 · 태그에 없는 검색어
 * @param viewCount   만든 시점의 조회수
 * @param likeCount   만든 시점의 추천수
 */
public record TopicSearchItem(
        String slug,
        String title,
        String subjectSlug,
        String subjectName,
        String colorAccent,
        List<String> tags,
        List<String> searchTerms,
        long viewCount,
        long likeCount
) {
}