package io.dev.cs_flow.controller;

import io.dev.cs_flow.common.interceptor.VisitorCookieInterceptor;
import io.dev.cs_flow.common.util.BreadcrumbLd;
import io.dev.cs_flow.common.util.OgImages;
import io.dev.cs_flow.common.util.SiteUrls;
import io.dev.cs_flow.common.util.SubjectSlugs;
import io.dev.cs_flow.dto.TopicInfo;
import io.dev.cs_flow.dto.TopicViewPath;
import io.dev.cs_flow.service.ErrorEntryService;
import io.dev.cs_flow.service.QuizService;
import io.dev.cs_flow.service.TopicLikeService;
import io.dev.cs_flow.service.TopicService;
import io.dev.cs_flow.service.VisualizerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestHeader;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * 토픽 학습 페이지 요청을 처리하는 컨트롤러.
 */
@Slf4j
@Controller
@RequiredArgsConstructor
public class TopicController {

    private final TopicService topicService;
    private final VisualizerService visualizerService;
    private final QuizService quizService;
    private final TopicLikeService topicLikeService;
    private final ErrorEntryService errorEntryService;

    @Value("${kakao.js-key}")
    private String kakaoJsKey;

    /**
     * 토픽 학습 페이지를 렌더링한다.
     * 토픽 정보와 연관 토픽 목록을 함께 전달한다.
     * 뷰 이름은 {@link VisualizerService#resolveTopicView}가 시각화 키의 묶음 폴더와 templateName으로 결정한다.
     *
     * @param subjectSlug 과목 영문 식별자
     * @param topicSlug   토픽 영문 식별자
     * @param visitorId   {@link VisitorCookieInterceptor}가 담은 방문자 ID, 없으면 null
     * @param userAgent   조회수에서 봇을 거르기 위한 User-Agent, 없으면 null
     * @param model       뷰에 전달할 데이터 모델
     * @return 토픽 학습 페이지 뷰 이름 (topics/{subjectSlug}/{assetGroup}/{templateName})
     */
    @GetMapping("/{subjectSlug:" + SubjectSlugs.PATTERN + "}/{topicSlug:[a-z0-9\\-]+}")
    public String topicDetail(@PathVariable String subjectSlug,
                              @PathVariable String topicSlug,
                              @RequestAttribute(name = VisitorCookieInterceptor.REQUEST_ATTR, required = false) String visitorId,
                              @RequestHeader(name = "User-Agent", required = false) String userAgent,
                              Model model){
        log.info("토픽 상세 페이지 요청 - subjectSlug: {}, topicSlug: {}", subjectSlug, topicSlug);

        TopicInfo topic = topicService.getPublishedTopic(subjectSlug, topicSlug);
        TopicViewPath viewPath = visualizerService.resolveTopicView(topic, subjectSlug);

        String encodedTopic = URLEncoder.encode(topicSlug, StandardCharsets.UTF_8);
        String canonicalUrl = SiteUrls.BASE + "/" + subjectSlug + "/" + encodedTopic;

        topicService.recordView(topicSlug, visitorId, userAgent);

        model.addAttribute("topic", topic);
        model.addAttribute("currentSubject", subjectSlug);
        model.addAttribute("sideNavTitle", topic.subject().name());
        model.addAttribute("sideNavAccent", topic.subject().colorAccent());
        model.addAttribute("sideNavFilterLabel", "토픽 거르기");
        model.addAttribute("sideNavItems", topicService.getSideNav(subjectSlug, topicSlug));
        model.addAttribute("ldJson", topicService.buildLdJson(topic, canonicalUrl));
        model.addAttribute("breadcrumbLd", BreadcrumbLd.build(List.of(
                new BreadcrumbLd.Crumb(topic.subject().name(), SiteUrls.BASE + "/" + subjectSlug),
                new BreadcrumbLd.Crumb(topic.title(), canonicalUrl))));
        model.addAttribute("ogImage", OgImages.url(subjectSlug, topicSlug));
        model.addAttribute("prevTopic", topicService.getPrevTopic(topic));
        model.addAttribute("nextTopic", topicService.getNextTopic(topic));
        model.addAttribute("relatedTopics", topicService.getRelatedTopics(topic));
        model.addAttribute("topicErrors", errorEntryService.getVerifiedByTopic(subjectSlug, topicSlug));
        model.addAttribute("quizQuestions", quizService.getQuestions(topicSlug));
        model.addAttribute("interviewQuestions", topicService.getInterviewQuestions(topicSlug));
        model.addAttribute("liked", visitorId != null && topicLikeService.isLiked(topicSlug, visitorId));
        model.addAttribute("likeCount", topicLikeService.countLikes(topicSlug));
        model.addAttribute("canonicalUrl", canonicalUrl);
        model.addAttribute("kakaoJsKey", kakaoJsKey);

        return viewPath.viewName();
    }
}