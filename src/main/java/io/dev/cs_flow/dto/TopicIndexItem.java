package io.dev.cs_flow.dto;

/**
 * 공개 토픽 한 줄. 홈 · 내 학습 페이지의 토픽 목록과 토픽 화면의 이전 · 다음 토픽 링크에 쓴다.
 *
 * @param slug        토픽 영문 식별자
 * @param title       토픽 제목
 * @param subjectSlug 과목 영문 식별자
 */
public record TopicIndexItem(String slug, String title, String subjectSlug) {
}