package io.dev.cs_flow.controller;

import io.dev.cs_flow.dto.ErrorCategoryCount;
import io.dev.cs_flow.dto.ErrorEntryView;
import io.dev.cs_flow.dto.TopicSearchCondition;
import io.dev.cs_flow.service.ErrorEntryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;

/**
 * 에러 메시지 사전 목록·상세 페이지 요청을 처리하는 컨트롤러.
 */
@Slf4j
@Controller
@RequiredArgsConstructor
public class ErrorEntryController {

    private final ErrorEntryService errorEntryService;

    /**
     * 에러 사전 목록 페이지를 렌더링한다.
     * 검색어(q)가 있으면 에러 메시지·제목·분류에 걸리는 항목만 보여주고, 검색엔진 색인에서 제외(noindex)한다.
     *
     * @param page  페이지 번호 (0-based, 기본값 0)
     * @param q     에러 문자열 검색어 (선택)
     * @param model 뷰에 전달할 데이터 모델
     * @return 목록 페이지 뷰 이름
     */
    @GetMapping("/errors")
    public String list(@RequestParam(required = false) String q, Model model) {
        return renderList(null, q, model);
    }

    /**
     * 에러 사전 분류별 목록 페이지를 렌더링한다.
     * 검증된 항목이 {@link ErrorCategoryCount#MIN_INDEXABLE}개 미만인 분류와 검색 결과는 색인에서 제외(noindex)한다.
     *
     * @param category 분류 slug
     * @param page     페이지 번호 (0-based, 기본값 0)
     * @param q        에러 문자열 검색어 (선택)
     * @param model    뷰에 전달할 데이터 모델
     * @return 목록 페이지 뷰 이름
     * @throws io.dev.cs_flow.common.exception.NotFoundException 항목이 없는 분류일 경우
     */
    @GetMapping("/errors/category/{category:[a-z0-9\\-]+}")
    public String listByCategory(@PathVariable String category,
                                 @RequestParam(required = false) String q,
                                 Model model) {
        return renderList(category, q, model);
    }

    /**
     * 전체 목록과 분류별 목록이 함께 쓰는 모델 구성과 뷰 이름 반환.
     *
     * @param category 분류 slug, 전체 목록이면 null
     * @param q        검색어 (선택)
     * @param model    뷰에 전달할 데이터 모델
     * @return 목록 페이지 뷰 이름
     */
    private String renderList(String category, String q, Model model) {
        TopicSearchCondition condition = new TopicSearchCondition(q, null);
        log.info("에러 사전 목록 요청 - category: {}, condition: {}", category, condition);

        ErrorCategoryCount current = errorEntryService.getCategory(category);
        List<ErrorEntryView> entries = errorEntryService.searchAll(category, condition);

        model.addAttribute("meta", errorEntryService.listMeta(current, condition));
        model.addAttribute("categories", errorEntryService.getCategories());
        model.addAttribute("category", category);
        model.addAttribute("current", current);
        model.addAttribute("basePath", errorEntryService.listPath(category));
        model.addAttribute("entries", entries);
        model.addAttribute("totalElements", entries.size());
        model.addAttribute("sideNavTitle", "에러 사전");
        model.addAttribute("sideNavFilterLabel", "분류 거르기");
        model.addAttribute("sideNavItems", errorEntryService.getSideNav(category));
        model.addAttribute("q", condition.query());
        model.addAttribute("filtered", condition.isFiltered());
        model.addAttribute("currentSection", "errors");
        return "errors/list";
    }

    /**
     * 에러 사전 항목 상세 페이지를 렌더링한다.
     * 검증되지 않은 항목은 접근은 가능하지만 검색엔진 색인에서 제외(noindex)하고 구조화 데이터를 내보내지 않는다.
     *
     * @param slug  항목 영문 식별자
     * @param model 뷰에 전달할 데이터 모델
     * @return 상세 페이지 뷰 이름
     */
    @GetMapping("/errors/{slug:[a-z0-9\\-]+}")
    public String detail(@PathVariable String slug, Model model) {
        log.info("에러 사전 상세 요청 - slug: {}", slug);

        ErrorEntryView entry = errorEntryService.getEntry(slug);

        model.addAttribute("entry", entry);
        model.addAttribute("meta", errorEntryService.detailMeta(entry));
        model.addAttribute("currentSection", "errors");
        model.addAttribute("sideNavTitle", "에러 사전");
        model.addAttribute("sideNavFilterLabel", "분류 거르기");
        model.addAttribute("sideNavItems", errorEntryService.getSideNav(entry.category()));
        return "errors/detail";
    }
}