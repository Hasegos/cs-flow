package io.dev.cs_flow.service;

import io.dev.cs_flow.common.exception.NotFoundException;
import io.dev.cs_flow.common.util.BreadcrumbLd;
import io.dev.cs_flow.common.util.OgImages;
import io.dev.cs_flow.common.util.SiteUrls;
import io.dev.cs_flow.dto.PageMeta;
import io.dev.cs_flow.dto.SubjectCardView;
import io.dev.cs_flow.dto.SubjectView;
import io.dev.cs_flow.dto.TopicIndexItem;
import io.dev.cs_flow.dto.TopicInfo;
import io.dev.cs_flow.dto.TopicSearchCondition;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Comparator;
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

    private static final int HOME_TOPICS = 6;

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
     * 홈에 보여 줄 과목 목록을 만든다. 과목마다 전체 토픽 수와 앞 순서 토픽 몇 개를 담는다.
     *
     * @return 과목 순서대로의 홈 과목 목록, 없으면 빈 리스트 반환
     */
    public List<SubjectCardView> getSubjectCards(){
        return contentStore.subjects().stream().map(subject -> {
            List<TopicInfo> topics = contentStore.topicsOf(subject.slug());
            return new SubjectCardView(subject.slug(), subject.name(), subject.colorAccent(), topics.size(),
                    topics.stream()
                            .sorted(Comparator.comparingInt(TopicInfo::seq))
                            .limit(HOME_TOPICS)
                            .map(t -> new TopicIndexItem(t.slug(), t.title(), subject.slug()))
                            .toList());
        }).toList();
    }

    /**
     * 과목 홈 페이지의 head 메타를 만든다. 검색어나 태그로 거른 목록은 색인에서 뺀다.
     *
     * @param subject   대상 과목
     * @param condition 검색 조건
     * @return 페이지 메타
     */
    public PageMeta pageMeta(SubjectView subject, TopicSearchCondition condition){
        String url = SiteUrls.BASE + "/" + subject.slug();
        return new PageMeta(
                subject.name() + " CS 지식 정리 | CS Flow",
                subject.name() + " 핵심 개념을 인터랙티브 시각화와 퀴즈로 정리합니다. 개발자 면접 대비 "
                        + subject.name() + " CS 지식 총정리.",
                url,
                OgImages.url(subject.slug(), "_index"),
                BreadcrumbLd.build(List.of(new BreadcrumbLd.Crumb(subject.name(), url))),
                null,
                condition.isFiltered());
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