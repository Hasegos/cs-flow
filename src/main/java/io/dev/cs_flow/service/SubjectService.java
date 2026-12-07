package io.dev.cs_flow.service;

import io.dev.cs_flow.common.exception.NotFoundException;
import io.dev.cs_flow.dto.SubjectView;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * 과목 관련 비즈니스 로직을 처리하는 서비스.
 * <p>
 * 콘텐츠 JSON({@link ContentStore})의 공개된 과목 목록 조회 및 단건 조회 기능을 제공한다.
 * </p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SubjectService {

    private final ContentStore contentStore;

    /**
     * 공개된 모든 과목 목록을 과목 순서대로 조회한다.
     *
     * @return 공개된 과목 목록, 없으면 빈 리스트 반환
     */
    public List<SubjectView> getPublishedSubjects(){
        log.debug("공개된 과목 목록 조회");
        return contentStore.subjects();
    }

    /**
     * slug로 공개된 과목 단건을 조회한다.
     *
     * @param slug 과목 영문 식별자
     * @return 공개된 과목
     * @throws NotFoundException 해당 slug의 공개된 과목이 없을 경우
     */
    public SubjectView getPublishedSubject(String slug){
        log.debug("과목 단건 조회 - slug: {}", slug);
        return contentStore.subject(slug)
                .orElseThrow(() -> new NotFoundException("존재하지 않는 과목입니다. slug: " + slug));
    }
}