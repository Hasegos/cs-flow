package io.dev.cs_flow.dto;

/**
 * 토픽 학습 페이지를 그리는 데 필요한 리소스 경로.
 *
 * @param viewName Thymeleaf 뷰 이름 (topics/{과목}/{묶음}/{templateName})
 */
public record TopicViewPath(String viewName) {
}