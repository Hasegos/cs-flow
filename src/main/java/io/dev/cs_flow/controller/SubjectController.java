package io.dev.cs_flow.controller;

import io.dev.cs_flow.common.util.PageRangeUtil;
import io.dev.cs_flow.common.util.SubjectSlugs;
import io.dev.cs_flow.dto.PageMeta;
import io.dev.cs_flow.dto.SubjectView;
import io.dev.cs_flow.dto.TopicInfo;
import io.dev.cs_flow.dto.TopicSearchCondition;
import io.dev.cs_flow.dto.TopicSearchItem;
import io.dev.cs_flow.service.SubjectService;
import io.dev.cs_flow.service.TopicService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.time.Duration;
import java.util.List;

/**
 * 과목 홈 페이지(태그·검색어 필터 포함)와 전체 검색 페이지, 검색 대체용 토픽 목록 요청을 처리하는 컨트롤러.
 */
@Slf4j
@Controller
@RequiredArgsConstructor
public class SubjectController {

    private final SubjectService subjectService;
    private final TopicService topicService;
    private static final int PAGE_SIZE = 10;
    private static final String DEFAULT_SORT = "default";

    /**
     * 과목 홈 페이지를 렌더링한다.
     * 과목 정보와 해당 과목의 공개된 토픽을 한 번에 전달한다. 과목당 토픽이 많아야 23개라 페이지로 나누지 않는다.
     * 검색어(q)·태그(tag)가 있으면 조건에 맞는 토픽만 보여주고, 검색엔진 색인에서 제외(noindex)한다.
     * 왼쪽 목차는 필터와 무관하게 과목 전체를 담아, 걸러 본 뒤에도 다른 토픽으로 바로 갈 수 있게 한다.
     *
     * @param subjectSlug 과목 영문 식별자
     * @param sort        정렬 기준 (default / view / like)
     * @param q           제목·태그·영문 이름 검색어 (선택)
     * @param tag         태그 필터 (선택)
     * @param model       뷰에 전달할 데이터 모델
     * @return 과목 홈 페이지 뷰 이름
     */
    @GetMapping("/{subjectSlug:" + SubjectSlugs.PATTERN + "}")
    public String subjectHome(
            @PathVariable String subjectSlug,
            @RequestParam(defaultValue = DEFAULT_SORT) String sort,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String tag,
            Model model){
        TopicSearchCondition condition = new TopicSearchCondition(q, tag);
        log.info("과목 홈 페이지 요청 - subjectSlug: {}, sort: {}, condition: {}", subjectSlug, sort, condition);

        List<TopicInfo> topics = topicService.getPublishedTopics(subjectSlug, condition, sort);

        SubjectView subject = subjectService.getPublishedSubject(subjectSlug);
        model.addAttribute("subject", subject);
        model.addAttribute("meta", subjectService.pageMeta(subject, condition));
        model.addAttribute("topics", topics);
        model.addAttribute("totalElements", topics.size());
        model.addAttribute("currentSubject", subjectSlug);
        model.addAttribute("sideNavTitle", subject.name());
        model.addAttribute("sideNavAccent", subject.colorAccent());
        model.addAttribute("sideNavFilterLabel", "토픽 거르기");
        model.addAttribute("sideNavItems", topicService.getSideNav(subjectSlug, null));
        model.addAttribute("currentSort", sort);
        model.addAttribute("tags", topicService.getPublishedTags(subjectSlug));
        model.addAttribute("q", condition.query());
        model.addAttribute("tag", condition.tag());
        model.addAttribute("condition", condition);
        model.addAttribute("filtered", condition.isFiltered());
        return "subject/subject";
    }

    /**
     * 전체 과목 검색 페이지를 렌더링한다.
     * 검색어가 없으면 결과 없이 검색창만 보여준다. 검색 결과 페이지는 색인에서 제외(noindex)한다.
     *
     * @param q     제목·태그·영문 이름 검색어
     * @param page  페이지 번호 (0-based, 기본값 0)
     * @param model 뷰에 전달할 데이터 모델
     * @return 검색 페이지 뷰 이름
     */
    @GetMapping("/search")
    public String search(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            Model model){
        TopicSearchCondition condition = new TopicSearchCondition(q, null);
        log.info("검색 페이지 요청 - condition: {}, page: {}", condition, page);

        if (condition.isFiltered()) {
            Page<TopicInfo> topicPage = topicService.getPublishedTopicsPageable(
                    null, condition, Math.max(0, page), PAGE_SIZE, "default");
            model.addAttribute("topics", topicPage.getContent());
            model.addAttribute("pageNumber", topicPage.getNumber());
            model.addAttribute("totalPages", topicPage.getTotalPages());
            model.addAttribute("totalElements", topicPage.getTotalElements());
            model.addAttribute("pageRange", PageRangeUtil.build(topicPage.getNumber(), topicPage.getTotalPages()));
        }
        model.addAttribute("q", condition.query());
        model.addAttribute("condition", condition);
        model.addAttribute("currentPage", "search");
        model.addAttribute("meta", PageMeta.of("/search", null, null, true));
        return "search/search";
    }

    /**
     * 전체 검색의 정적 대체용 토픽 목록을 JSON으로 돌려준다.
     * <p>
     * 서버가 꺼져 Cloudflare 스냅샷이 응답하면 search.js가 이 목록을 걸러 결과를 그린다. 스냅샷을 구울 때 같이 굽는다.
     * 조회수 · 추천수가 들어 있어 짧게 캐시하고, 검색 결과에 JSON이 뜰 이유는 없으므로 색인을 막는다.
     * </p>
     *
     * @return 기본 순서의 공개 토픽 검색 항목 목록
     */
    @GetMapping(value = "/data/search.json", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<List<TopicSearchItem>> searchData(){
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(10)).cachePublic())
                .header("X-Robots-Tag", "noindex")
                .body(topicService.getSearchItems());
    }
}