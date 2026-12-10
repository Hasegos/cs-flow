package io.dev.cs_flow.dto;

import java.util.List;

/**
 * 홈의 과목 한 줄. 과목 이름 옆에 앞쪽 토픽 몇 개를 바로 보여 준다.
 *
 * @param slug        과목 영문 식별자
 * @param name        과목 이름
 * @param colorAccent 강조 색상
 * @param topicCount  과목의 공개 토픽 수
 * @param topics      앞쪽 토픽 목록
 */
public record SubjectCardView(String slug, String name, String colorAccent, int topicCount,
                              List<TopicIndexItem> topics) {
}
