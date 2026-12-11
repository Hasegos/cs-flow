package io.dev.cs_flow.service;

import io.dev.cs_flow.common.exception.NotFoundException;
import io.dev.cs_flow.common.util.BotDetector;
import io.dev.cs_flow.common.util.BreadcrumbLd;
import io.dev.cs_flow.common.util.OgImages;
import io.dev.cs_flow.common.util.SearchPatterns;
import io.dev.cs_flow.common.util.SiteUrls;
import io.dev.cs_flow.dto.InterviewQuestionView;
import io.dev.cs_flow.dto.TagCount;
import io.dev.cs_flow.dto.PageMeta;
import io.dev.cs_flow.dto.QuizQuestionView;
import io.dev.cs_flow.dto.SideNavItem;
import io.dev.cs_flow.dto.TopicIndexItem;
import io.dev.cs_flow.dto.TopicInfo;
import io.dev.cs_flow.dto.TopicSearchCondition;
import io.dev.cs_flow.dto.TopicSearchItem;
import io.dev.cs_flow.dto.TopicTagView;
import io.dev.cs_flow.model.TopicStat;
import io.dev.cs_flow.repository.TopicStatRepository;
import io.dev.cs_flow.repository.TopicViewRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

/**
 * 토픽 관련 비즈니스 로직을 처리하는 서비스.
 * <p>
 * 토픽 내용(제목, 태그, 순서 등)은 콘텐츠 JSON({@link ContentStore})에서 읽고,
 * 조회수 · 추천수는 DB {@code topic_stat} 테이블에서 slug로 읽어 합친다.
 * 과목 slug 기반 토픽 목록(검색어 · 태그 필터 포함), 단건 조회, 태그 기반 연관 토픽,
 * 과목별 태그 집계, JSON-LD 생성, 내 학습용 토픽 목록, 조회 기록 기능을 제공한다.
 * </p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TopicService {

    private final ContentStore contentStore;
    private final TopicStatRepository topicStatRepository;
    private final TopicViewRepository topicViewRepository;
    private final ObjectMapper objectMapper;

    private static final int VIEW_RETENTION_DAYS = 30;

    /**
     * 과목 slug와 토픽 slug로 공개된 토픽 단건을 조회한다.
     *
     * @param subjectSlug 과목 영문 식별자
     * @param topicSlug   토픽 영문 식별자
     * @return 공개된 토픽
     * @throws NotFoundException 해당 slug의 공개된 토픽이 없을 경우
     */
    public TopicInfo getPublishedTopic(String subjectSlug, String topicSlug){
        log.debug("토픽 단건 조회 - subjectSlug: {}, topicSlug: {}", subjectSlug, topicSlug);
        return contentStore.topic(subjectSlug, topicSlug)
                .orElseThrow(() -> new NotFoundException(
                        "존재하지않는 토픽입니다. subjectSlug: " + subjectSlug + ", topicSlug: " + topicSlug
                ));
    }

    /**
     * 특정 토픽과 태그가 하나라도 겹치는 연관 토픽 목록을 전체 순서대로 조회한다. 본인은 제외한다.
     *
     * @param topic 기준 토픽
     * @return 연관 토픽 목록, 없으면 빈 리스트 반환
     */
    public List<TopicInfo> getRelatedTopics(TopicInfo topic){
        Set<String> tags = topic.tags().stream().map(TopicTagView::tag).collect(Collectors.toSet());
        return contentStore.topics().stream()
                .filter(t -> !t.slug().equals(topic.slug()))
                .filter(t -> t.tags().stream().anyMatch(tag -> tags.contains(tag.tag())))
                .toList();
    }

    /**
     * 같은 과목에서 현재 토픽 다음 순서의 공개 토픽을 조회한다.
     *
     * @param topic 현재 토픽
     * @return 다음 토픽, 과목의 마지막 토픽이면 null
     */
    public TopicIndexItem getNextTopic(TopicInfo topic){
        return neighbor(topic, 1);
    }

    /**
     * 같은 과목에서 현재 토픽 바로 앞 순서의 공개 토픽을 조회한다.
     *
     * @param topic 현재 토픽
     * @return 이전 토픽, 과목의 첫 토픽이면 null
     */
    public TopicIndexItem getPrevTopic(TopicInfo topic){
        return neighbor(topic, -1);
    }

    /**
     * 같은 과목 안에서 기준 토픽에서 offset만큼 떨어진 토픽을 요약으로 돌려준다.
     *
     * @param topic  기준 토픽
     * @param offset 기준 토픽에서 떨어진 칸 수(이전은 음수, 다음은 양수)
     * @return 이웃 토픽 요약, 과목의 처음이나 끝을 벗어나면 null
     */
    private TopicIndexItem neighbor(TopicInfo topic, int offset){
        List<TopicInfo> siblings = contentStore.topicsOf(topic.subject().slug());
        for (int i = 0; i < siblings.size(); i++) {
            if (siblings.get(i).slug().equals(topic.slug())) {
                int at = i + offset;
                if (at < 0 || at >= siblings.size()) {
                    return null;
                }
                TopicInfo found = siblings.get(at);
                return new TopicIndexItem(found.slug(), found.title(), found.subject().slug());
            }
        }
        return null;
    }

    /**
     * 조건에 맞는 공개된 토픽 목록을 페이지 단위로 조회한다. 조회수 · 추천수는 DB 값을 slug로 합친다.
     *
     * @param subjectSlug 과목 영문 식별자, null이면 전체 과목
     * @param condition   검색 조건 (검색어는 제목 · 태그 · 영문 slug · 검색어 목록에서 대소문자·띄어쓰기 무시 부분 일치, 태그는 정확히 일치)
     * @param page        페이지 번호 (0-based)
     * @param size        페이지 크기
     * @param sort        정렬 기준 ("view"면 조회수 내림차순, "like"면 추천수 내림차순, 그 외는 전체 순서(seq) 오름차순)
     * @return 공개된 토픽 Page 객체
     */
    @Transactional(readOnly = true)
    public Page<TopicInfo> getPublishedTopicsPageable(String subjectSlug, TopicSearchCondition condition,
                                                      int page, int size, String sort){
        log.debug("토픽 목록 조회 - subjectSlug: {}, condition: {}, page: {}, size: {}, sort: {}",
                subjectSlug, condition, page, size, sort);
        Map<String, TopicStat> stats = new HashMap<>();
        topicStatRepository.findAll().forEach(s -> stats.put(s.getSlug(), s));

        String query = SearchPatterns.normalizeQuery(condition.query());
        List<TopicInfo> matched = (subjectSlug == null ? contentStore.topics() : contentStore.topicsOf(subjectSlug))
                .stream()
                .filter(t -> condition.tag() == null || t.tags().stream().anyMatch(tag -> tag.tag().equals(condition.tag())))
                .filter(t -> query == null
                        || SearchPatterns.contains(t.title(), query)
                        || SearchPatterns.contains(t.slug(), query)
                        || SearchPatterns.contains(t.slug().replace("-", ""), query)
                        || t.searchTerms().stream().anyMatch(term -> SearchPatterns.contains(term, query))
                        || t.tags().stream().anyMatch(tag -> SearchPatterns.contains(tag.tag(), query)))
                .map(t -> {
                    TopicStat s = stats.get(t.slug());
                    return s == null ? t : t.withCounts(s.getViewCount(), s.getLikeCount());
                })
                .sorted(comparator(sort, stats))
                .toList();

        Pageable pageable = PageRequest.of(page, size);
        int from = (int) Math.min(pageable.getOffset(), matched.size());
        int to = Math.min(from + size, matched.size());
        return new PageImpl<>(matched.subList(from, to), pageable, matched.size());
    }

    /**
     * 정렬 기준에 맞는 비교자를 만든다. 동점이면 먼저 그 수에 도달한 토픽, 그다음 전체 순서(seq) 순이다.
     *
     * @param sort  정렬 기준({@code view}, {@code like}, 그 외는 전체 순서)
     * @param stats 토픽 slug별 조회수 · 추천수 통계
     * @return 토픽 비교자
     */
    private static Comparator<TopicInfo> comparator(String sort, Map<String, TopicStat> stats){
        Comparator<TopicInfo> bySeq = Comparator.comparingInt(TopicInfo::seq);
        Comparator<LocalDateTime> nullsLast = Comparator.nullsLast(Comparator.naturalOrder());
        if ("view".equals(sort)) {
            return Comparator.comparingLong(TopicInfo::viewCount).reversed()
                    .thenComparing(t -> stats.containsKey(t.slug()) ? stats.get(t.slug()).getViewCountUpdatedAt() : null, nullsLast)
                    .thenComparing(bySeq);
        }
        if ("like".equals(sort)) {
            return Comparator.comparingLong(TopicInfo::likeCount).reversed()
                    .thenComparing(t -> stats.containsKey(t.slug()) ? stats.get(t.slug()).getLikeCountUpdatedAt() : null, nullsLast)
                    .thenComparing(bySeq);
        }
        return bySeq;
    }

    /**
     * 과목에 속한 공개 토픽 전체를 전체 순서(seq)대로 왼쪽 목차 형태로 조회한다.
     * <p>
     * 과목 홈과 토픽 상세가 같은 목록을 쓴다. 조회수 · 추천수를 쓰지 않으므로 DB를 조회하지 않는다.
     * </p>
     *
     * @param subjectSlug     과목 영문 식별자
     * @param currentTopicSlug 지금 보고 있는 토픽 slug, 과목 홈이면 null
     * @return 과목 전체 토픽 목차, 없으면 빈 리스트 반환
     */
    public List<SideNavItem> getSideNav(String subjectSlug, String currentTopicSlug){
        List<TopicInfo> topics = contentStore.topicsOf(subjectSlug).stream()
                .sorted(Comparator.comparingInt(TopicInfo::seq))
                .toList();

        List<SideNavItem> items = new ArrayList<>(topics.size());
        for (int i = 0; i < topics.size(); i++) {
            TopicInfo t = topics.get(i);
            items.add(SideNavItem.numbered(
                    t.slug(),
                    "/" + t.subject().slug() + "/" + t.slug(),
                    t.title(),
                    i + 1,
                    t.slug().equals(currentTopicSlug)));
        }
        return items;
    }

    /**
     * 조건에 맞는 공개된 토픽 전체를 한 번에 조회한다. 조회수 · 추천수는 DB 값을 slug로 합친다.
     * <p>
     * 과목 홈은 토픽이 많아야 23개라 페이지로 나누지 않고 전부 보여 준다.
     * 페이지 단위가 필요한 검색 화면은 {@link #getPublishedTopicsPageable} 쪽을 쓴다.
     * </p>
     *
     * @param subjectSlug 과목 영문 식별자, null이면 전체 과목
     * @param condition   검색 조건
     * @param sort        정렬 기준
     * @return 공개된 토픽 목록, 없으면 빈 리스트 반환
     */
    @Transactional(readOnly = true)
    public List<TopicInfo> getPublishedTopics(String subjectSlug, TopicSearchCondition condition, String sort){
        return getPublishedTopicsPageable(subjectSlug, condition, 0, Integer.MAX_VALUE, sort).getContent();
    }

    /**
     * 전체 검색의 정적 대체용 토픽 목록을 만든다. 서버가 꺼져 스냅샷이 응답할 때 브라우저가 이 목록을 걸러 결과를 그린다.
     *
     * @return 기본 순서의 공개 토픽 검색 항목 (조회수 · 추천수는 만든 시점 값)
     */
    @Transactional(readOnly = true)
    public List<TopicSearchItem> getSearchItems(){
        return getPublishedTopics(null, new TopicSearchCondition(null, null), "default").stream()
                .map(t -> new TopicSearchItem(t.slug(), t.title(), t.subject().slug(), t.subject().name(),
                        t.subject().colorAccent(), t.tags().stream().map(TopicTagView::tag).toList(),
                        t.searchTerms(), t.viewCount(), t.likeCount()))
                .toList();
    }

    /**
     * 과목에 속한 공개 토픽의 태그 목록을 토픽 수와 함께 조회한다.
     *
     * @param subjectSlug 과목 영문 식별자
     * @return 태그와 토픽 수 목록 (토픽 수 내림차순, 태그 오름차순), 없으면 빈 리스트 반환
     */
    public List<TagCount> getPublishedTags(String subjectSlug){
        Map<String, Long> counts = new HashMap<>();
        contentStore.topicsOf(subjectSlug).forEach(t ->
                t.tags().forEach(tag -> counts.merge(tag.tag(), 1L, Long::sum)));
        return counts.entrySet().stream()
                .map(e -> new TagCount(e.getKey(), e.getValue()))
                .sorted(Comparator.comparingLong(TagCount::count).reversed().thenComparing(TagCount::tag))
                .toList();
    }

    /**
     * 토픽의 면접 질문을 순서대로 조회한다.
     *
     * @param topicSlug 토픽 영문 식별자
     * @return 면접 질문 목록, 없으면 빈 리스트 반환
     */
    public List<InterviewQuestionView> getInterviewQuestions(String topicSlug){
        return contentStore.interviews(topicSlug);
    }

    /**
     * 홈 · 내 학습 페이지에서 쓸 공개 토픽 목록을 JSON 문자열로 만든다.
     * <p>
     * 브라우저에 저장된 학습 기록(slug)을 제목·과목과 매칭하는 데 쓰인다 (이어서 학습하기, 내 학습 목록).
     * </p>
     *
     * @return [{slug, title, subjectSlug}] 형태의 JSON 문자열
     */
    @Cacheable("topicIndex")
    public String getTopicIndexJson(){
        log.debug("공개 토픽 목록(JSON) 조회");
        List<TopicIndexItem> items = contentStore.topics().stream()
                .map(t -> new TopicIndexItem(t.slug(), t.title(), t.subject().slug()))
                .toList();
        return objectMapper.writeValueAsString(items);
    }

    /**
     * 토픽 학습 페이지의 head 메타를 만든다. 제목과 설명은 head 조각이 토픽에서 바로 읽는다.
     *
     * @param topic 대상 토픽
     * @return 정식 주소 · 미리보기 이미지 · 빵부스러기 · 본문 JSON-LD 를 담은 페이지 메타
     */
    public PageMeta pageMeta(TopicInfo topic){
        String subjectUrl = SiteUrls.BASE + "/" + topic.subject().slug();
        String canonicalUrl = subjectUrl + "/" + URLEncoder.encode(topic.slug(), StandardCharsets.UTF_8);
        String breadcrumbLd = BreadcrumbLd.build(List.of(
                new BreadcrumbLd.Crumb(topic.subject().name(), subjectUrl),
                new BreadcrumbLd.Crumb(topic.title(), canonicalUrl)));
        String imageUrl = OgImages.url(topic.subject().slug(), topic.slug());
        return new PageMeta(null, null, canonicalUrl, imageUrl,
                breadcrumbLd, buildLdJson(topic, canonicalUrl, imageUrl), false);
    }

    /**
     * 토픽 학습 페이지용 JSON-LD 를 만든다. 학습 자료(LearningResource)와, 퀴즈가 있으면 퀴즈(Quiz)를 담는다.
     *
     * @param topic        대상 토픽
     * @param canonicalUrl 토픽 페이지 canonical URL
     * @param imageUrl     미리보기 이미지 절대 주소, 없으면 null
     * @return {@code @graph} 형식의 JSON-LD 문자열, 직렬화 실패 시 null
     */
    private String buildLdJson(TopicInfo topic, String canonicalUrl, String imageUrl){
        Map<String, Object> resource = new LinkedHashMap<>();
        resource.put("@type", "LearningResource");
        resource.put("name", topic.title());
        resource.put("description", topic.metaDescription());
        resource.put("url", canonicalUrl);
        resource.put("inLanguage", "ko");
        if (topic.updatedOn() != null) {
            resource.put("dateModified", topic.updatedOn().toString());
        }
        List<String> keywords = new ArrayList<>(topic.tags().stream().map(TopicTagView::tag).toList());
        keywords.addAll(topic.searchTerms());
        if (!keywords.isEmpty()) {
            resource.put("keywords", String.join(", ", keywords));
        }
        resource.put("about", thing(topic.subject().name()));
        resource.put("learningResourceType", List.of("인터랙티브 시각화", "퀴즈"));
        resource.put("isAccessibleForFree", true);
        if (imageUrl != null) {
            resource.put("image", imageUrl);
        }
        resource.put("provider", SiteUrls.organization());

        List<Object> graph = new ArrayList<>(List.of(resource));
        List<QuizQuestionView> quizzes = contentStore.quizzes(topic.slug());
        if (!quizzes.isEmpty()) {
            graph.add(quizLd(topic, quizzes));
        }

        Map<String, Object> ld = new LinkedHashMap<>();
        ld.put("@context", "https://schema.org");
        ld.put("@graph", graph);
        try {
            return objectMapper.writeValueAsString(ld).replace("<", "\\u003c");
        } catch (Exception e) {
            log.warn("JSON-LD 직렬화 실패 - topicSlug: {}", topic.slug(), e);
            return null;
        }
    }

    /**
     * 퀴즈 문항을 Google 교육 Q&A 형식의 Quiz JSON-LD 로 만든다. 정답 외 보기는 suggestedAnswer 로 담는다.
     *
     * @param topic   대상 토픽
     * @param quizzes 퀴즈 문항 목록 (비어 있지 않다)
     * @return Quiz 맵
     */
    private Map<String, Object> quizLd(TopicInfo topic, List<QuizQuestionView> quizzes){
        List<Map<String, Object>> questions = new ArrayList<>();
        for (QuizQuestionView q : quizzes) {
            Map<String, String> options = new LinkedHashMap<>();
            options.put("A", q.optionA());
            options.put("B", q.optionB());
            options.put("C", q.optionC());
            options.put("D", q.optionD());

            Map<String, Object> accepted = answer(options.get(q.answer()));
            if (q.explanation() != null && !q.explanation().isBlank()) {
                accepted.put("answerExplanation",
                        Map.of("@type", "Comment", "text", q.explanation()));
            }
            Map<String, Object> question = new LinkedHashMap<>();
            question.put("@type", "Question");
            question.put("eduQuestionType", "Multiple choice");
            question.put("text", q.prompt());
            question.put("suggestedAnswer", options.entrySet().stream()
                    .filter(e -> !e.getKey().equals(q.answer()) && e.getValue() != null)
                    .map(e -> answer(e.getValue()))
                    .toList());
            question.put("acceptedAnswer", accepted);
            questions.add(question);
        }

        Map<String, Object> quiz = new LinkedHashMap<>();
        quiz.put("@type", "Quiz");
        quiz.put("name", topic.title() + " 퀴즈");
        quiz.put("about", thing(topic.title()));
        quiz.put("inLanguage", "ko");
        quiz.put("hasPart", questions);
        return quiz;
    }

    /**
     * JSON-LD 의 보기 하나(Answer)를 만든다.
     *
     * @param text 보기 글
     * @return Answer 맵 (해설을 덧붙일 수 있게 바꿀 수 있는 맵)
     */
    private static Map<String, Object> answer(String text){
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("@type", "Answer");
        answer.put("text", text);
        return answer;
    }

    /**
     * JSON-LD 의 주제(Thing)를 만든다.
     *
     * @param name 주제 이름
     * @return Thing 맵
     */
    private static Map<String, Object> thing(String name){
        return Map.of("@type", "Thing", "name", name);
    }

    /**
     * 토픽 조회를 기록한다. 방문자를 알 수 없거나 크롤러면 세지 않고, 같은 방문자가 오늘 이미 조회했으면 무시한다.
     *
     * @param topicSlug 토픽 영문 식별자
     * @param visitorId 익명 방문자 식별자, 없으면 null
     * @param userAgent 요청의 User-Agent 헤더, 없으면 null
     */
    @Transactional
    public void recordView(String topicSlug, String visitorId, String userAgent){
        if (visitorId == null || BotDetector.isBot(userAgent)) {
            return;
        }
        int inserted = topicViewRepository.recordViewIfNew(topicSlug, visitorId);
        if (inserted > 0) {
            topicStatRepository.incrementViewCount(topicSlug);
            log.info("조회수 증가 - topicSlug: {}", topicSlug);
        }
    }

    /**
     * 30일이 지난 조회 기록을 지운다. 기동 1분 뒤와 그 뒤 하루마다 돈다.
     * 이 기록은 같은 날 중복을 막는 데만 쓰고, 조회수 합계는 {@code topic_stat} 에 남는다.
     */
    @Scheduled(initialDelay = 1, fixedDelay = 24 * 60, timeUnit = TimeUnit.MINUTES)
    @Transactional
    public void purgeOldViews(){
        int deleted = topicViewRepository.deleteViewedBefore(LocalDate.now().minusDays(VIEW_RETENTION_DAYS));
        if (deleted > 0) {
            log.info("지난 조회 기록 삭제 - {}건", deleted);
        }
    }
}