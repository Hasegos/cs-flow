package io.dev.cs_flow.service;

import io.dev.cs_flow.common.exception.NotFoundException;
import io.dev.cs_flow.dto.TopicInfo;
import io.dev.cs_flow.dto.TopicViewPath;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * 시각화 관련 비즈니스 로직을 처리하는 서비스.
 * <p>
 * 토픽의 시각화 JS 키({@code visual.key}) 안의 묶음 폴더(assetGroup)로 토픽 학습 페이지의 뷰 이름을 결정한다.
 * 키와 templateName 형식은 기동 때 {@link ContentLoader}가 검증한다.
 * </p>
 */
@Slf4j
@Service
public class VisualizerService {

    /**
     * 토픽의 학습 페이지 뷰 이름을 결정한다.
     * <p>
     * 키는 {과목}/{묶음}/{이름} 형식이다 (예: arch/11-20/branch-prediction).
     * 뷰 이름은 topics/{과목}/{묶음}/{templateName} 이다.
     * </p>
     *
     * @param topic       대상 토픽
     * @param subjectSlug 요청 URL의 과목 영문 식별자
     * @return 뷰 이름
     * @throws NotFoundException 시각화 정보가 없을 경우 (공개 전 토픽을 보여 줄 때)
     */
    public TopicViewPath resolveTopicView(TopicInfo topic, String subjectSlug){
        log.debug("시각화 경로 조회 - topicSlug: {}", topic.slug());
        if (topic.visual() == null || topic.visual().key() == null) {
            throw new NotFoundException("시각화 정보가 존재하지 않습니다. topicSlug: " + topic.slug());
        }
        String assetGroup = topic.visual().key().split("/")[1];
        String viewName = "topics/" + subjectSlug + "/" + assetGroup + "/" + topic.templateName();
        return new TopicViewPath(viewName);
    }
}