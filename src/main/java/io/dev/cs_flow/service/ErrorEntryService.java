package io.dev.cs_flow.service;

import io.dev.cs_flow.common.exception.NotFoundException;
import io.dev.cs_flow.common.util.BreadcrumbLd;
import io.dev.cs_flow.common.util.OgImages;
import io.dev.cs_flow.common.util.SearchPatterns;
import io.dev.cs_flow.common.util.SiteUrls;
import io.dev.cs_flow.dto.ContentError;
import io.dev.cs_flow.dto.ErrorCategoryCount;
import io.dev.cs_flow.dto.PageMeta;
import io.dev.cs_flow.dto.SideNavItem;
import io.dev.cs_flow.dto.ErrorEntrySummary;
import io.dev.cs_flow.dto.ErrorEntryView;
import io.dev.cs_flow.dto.TopicSearchCondition;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * 에러 사전 관련 비즈니스 로직을 처리하는 서비스.
 * <p>
 * 콘텐츠 JSON({@link ContentStore})에서 항목 단건 조회, 에러 문자열 검색, 분류 집계와 왼쪽 목차,
 * 목록 · 항목 페이지의 head 메타와 TechArticle JSON-LD 생성 기능을 제공한다. 검증되지 않은 항목은 JSON-LD를 만들지 않는다.
 * </p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ErrorEntryService {

    private static final int DESCRIPTION_MESSAGE_MAX = 90;
    private static final String ERRORS_URL = SiteUrls.BASE + "/errors";

    private final ContentStore contentStore;
    private final ObjectMapper objectMapper;

    /**
     * slug로 항목 단건을 조회한다. 검증 여부와 관계없이 조회되며, 색인 여부는 화면에서 구분한다.
     *
     * @param slug 항목 영문 식별자
     * @return 항목 (근거 링크, 관련 개념 포함)
     * @throws NotFoundException 해당 slug의 항목이 없을 경우
     */
    public ErrorEntryView getEntry(String slug) {
        log.debug("에러 항목 단건 조회 - slug: {}", slug);
        return contentStore.errorEntry(slug)
                .orElseThrow(() -> new NotFoundException("존재하지 않는 에러 항목입니다. slug: " + slug));
    }

    /**
     * 조건에 맞는 항목 전체를 한 번에 조회한다. 항목이 28개뿐이라 목록 화면은 페이지로 나누지 않는다.
     *
     * @param category  분류 slug, 전체면 null
     * @param condition 검색 조건
     * @return 조건에 맞는 항목 목록, 없으면 빈 리스트 반환
     */
    public List<ErrorEntryView> searchAll(String category, TopicSearchCondition condition) {
        String query = SearchPatterns.normalizeQuery(condition.query());
        return contentStore.errorEntries().stream()
                .filter(e -> category == null || e.category().equals(category))
                .filter(e -> query == null
                        || SearchPatterns.contains(e.errorMessage(), query)
                        || SearchPatterns.contains(e.title(), query)
                        || SearchPatterns.contains(e.category(), query))
                .sorted(Comparator.comparingInt(ErrorEntryView::order).reversed())
                .toList();
    }

    /**
     * 토픽에 연결된 검증된 항목 요약을 등록 순으로 조회한다. 토픽 페이지의 "이 개념에서 만나는 에러"에 쓴다.
     *
     * @param subjectSlug 과목 영문 식별자
     * @param topicSlug   토픽 영문 식별자
     * @return 항목 요약 목록, 없으면 빈 리스트 반환
     */
    public List<ErrorEntrySummary> getVerifiedByTopic(String subjectSlug, String topicSlug) {
        return contentStore.errorEntries().stream()
                .filter(ErrorEntryView::verified)
                .filter(e -> e.topics().stream()
                        .anyMatch(t -> t.slug().equals(topicSlug) && t.subject().slug().equals(subjectSlug)))
                .map(e -> new ErrorEntrySummary(e.slug(), e.title(), e.errorMessage()))
                .toList();
    }

    /**
     * 분류별 항목 수를 항목이 많은 분류부터 조회한다. 왼쪽 분류 목차, 분류 조회, sitemap에 쓴다.
     *
     * @return 분류별 항목 수 목록, 항목이 없으면 빈 리스트 반환
     */
    public List<ErrorCategoryCount> getCategories() {
        Map<String, long[]> counts = new TreeMap<>();
        for (ErrorEntryView e : contentStore.errorEntries()) {
            long[] c = counts.computeIfAbsent(e.category(), k -> new long[2]);
            c[0]++;
            if (e.verified()) {
                c[1]++;
            }
        }
        return counts.entrySet().stream()
                .map(e -> new ErrorCategoryCount(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .sorted(Comparator.comparingLong(ErrorCategoryCount::total).reversed()
                        .thenComparing(ErrorCategoryCount::category))
                .toList();
    }

    /**
     * 왼쪽 목차에 쓸 분류 목록을 만든다. 맨 앞에 전체가 오고 그 뒤로 항목이 많은 분류 순이다.
     * <p>
     * 검증된 항목이 {@link ErrorCategoryCount#MIN_INDEXABLE}개 미만인 분류는 페이지가 색인에서 빠지므로
     * 링크에 {@code nofollow}를 달아 크롤러가 따라가지 않게 한다.
     * </p>
     *
     * @param current 지금 보고 있는 분류 slug, 전체 목록이면 null
     * @return 왼쪽 목차 항목 목록
     */
    public List<SideNavItem> getSideNav(String current) {
        List<ErrorCategoryCount> categories = getCategories();
        long total = categories.stream().mapToLong(ErrorCategoryCount::total).sum();

        List<SideNavItem> items = new ArrayList<>(categories.size() + 1);
        items.add(SideNavItem.counted("", "/errors", "전체", total, current == null, false));
        categories.forEach(c -> items.add(SideNavItem.counted(
                c.category(),
                "/errors/category/" + c.category(),
                c.label(),
                c.total(),
                c.category().equals(current),
                !c.indexable())));
        return items;
    }

    /**
     * 분류 하나의 항목 수와 이름을 돌려준다.
     *
     * @param category 분류 slug, 전체 목록이면 null
     * @return 분류별 집계, 분류가 null 이면 null
     * @throws NotFoundException 없는 분류일 때
     */
    public ErrorCategoryCount getCategory(String category) {
        if (category == null) {
            return null;
        }
        return getCategories().stream()
                .filter(c -> c.category().equals(category))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("존재하지 않는 에러 분류입니다. category: " + category));
    }

    /**
     * 목록 페이지의 사이트 안 경로를 만든다.
     *
     * @param category 분류 slug, 전체 목록이면 null
     * @return {@code /errors} 또는 {@code /errors/category/{분류}}
     */
    public String listPath(String category) {
        return category == null ? "/errors" : "/errors/category/" + category;
    }

    /**
     * 목록 페이지의 head 메타를 만든다. 검색어로 거른 목록과 색인하지 않는 분류는 색인에서 뺀다.
     *
     * @param current   현재 분류, 전체 목록이면 null
     * @param condition 검색 조건
     * @return 페이지 메타
     */
    public PageMeta listMeta(ErrorCategoryCount current, TopicSearchCondition condition) {
        String canonicalUrl = SiteUrls.BASE + listPath(current == null ? null : current.category());
        List<BreadcrumbLd.Crumb> crumbs = new ArrayList<>(List.of(new BreadcrumbLd.Crumb("에러 사전", ERRORS_URL)));
        String title;
        String description;
        if (current == null) {
            title = "에러 메시지 사전 | CS Flow";
            description = "에러 메시지 원문으로 찾는 원인과 해결 방법. 발생 환경과 근거 링크를 함께 정리하고, "
                    + "직접 재현해 검증한 항목만 표시합니다.";
        } else {
            crumbs.add(new BreadcrumbLd.Crumb(current.label(), canonicalUrl));
            title = current.label() + " 에러 메시지 모음 | CS Flow 에러 사전";
            description = current.label() + " 에러 메시지 " + current.total()
                    + "개의 원인과 해결 방법. 발생 환경과 근거 링크를 함께 정리하고, 직접 재현해 검증한 항목은 검증됨으로 표시합니다.";
        }
        String ogImage = OgImages.url("errors", current == null ? "_index" : "_category-" + current.category());
        boolean noindex = condition.isFiltered() || (current != null && !current.indexable());
        return new PageMeta(title, description, canonicalUrl, ogImage, BreadcrumbLd.build(crumbs), null, noindex);
    }

    /**
     * 항목 페이지의 head 메타를 만든다. 검증되지 않은 항목은 색인에서 빼고 본문 JSON-LD 를 만들지 않는다.
     *
     * @param entry 대상 항목
     * @return 페이지 메타
     */
    public PageMeta detailMeta(ErrorEntryView entry) {
        String canonicalUrl = ERRORS_URL + "/" + URLEncoder.encode(entry.slug(), StandardCharsets.UTF_8);
        String breadcrumbLd = BreadcrumbLd.build(List.of(
                new BreadcrumbLd.Crumb("에러 사전", ERRORS_URL),
                new BreadcrumbLd.Crumb(entry.title(), canonicalUrl)));
        return new PageMeta(entry.shortTitle() + " 해결 | CS Flow", describe(entry), canonicalUrl,
                OgImages.url("errors", entry.slug()), breadcrumbLd, buildLdJson(entry, canonicalUrl), !entry.verified());
    }

    /**
     * 항목 페이지의 meta description 문구를 만든다. 항목에 설명이 있으면 그것을, 없으면 에러 메시지 첫 줄을 넣은 기본 문장을 쓴다.
     *
     * @param entry 대상 항목
     * @return 검색 결과에 보일 문장
     */
    private String describe(ErrorEntryView entry) {
        if (entry.metaDescription() != null && !entry.metaDescription().isBlank()) {
            return entry.metaDescription();
        }
        String firstLine = entry.errorMessage().strip().lines().findFirst().orElse("").strip();
        if (firstLine.length() > DESCRIPTION_MESSAGE_MAX) {
            firstLine = firstLine.substring(0, DESCRIPTION_MESSAGE_MAX) + "…";
        }
        return "\"" + firstLine + "\" 에러의 원인, 해결 방법, 재현 방법을 근거 링크와 함께 정리했습니다.";
    }

    /**
     * 항목 페이지용 JSON-LD(TechArticle)를 생성한다. 검증되지 않은 항목은 만들지 않는다.
     *
     * @param entry        대상 항목
     * @param canonicalUrl 항목 페이지 canonical URL
     * @return JSON-LD 문자열, 검증되지 않았거나 직렬화에 실패하면 null
     */
    private String buildLdJson(ErrorEntryView entry, String canonicalUrl) {
        if (!entry.verified()) {
            return null;
        }
        Map<String, Object> publisher = SiteUrls.organization();
        LocalDate modified = entry.verifiedOn() != null ? entry.verifiedOn() : entry.createdOn();
        Map<String, Object> ld = new LinkedHashMap<>();
        ld.put("@context", "https://schema.org");
        ld.put("@type", "TechArticle");
        ld.put("headline", entry.title());
        ld.put("description", describe(entry));
        ld.put("url", canonicalUrl);
        ld.put("mainEntityOfPage", canonicalUrl);
        ld.put("inLanguage", "ko");
        ld.put("datePublished", entry.createdOn().toString());
        ld.put("dateModified", modified.toString());
        ld.put("author", publisher);
        ld.put("publisher", publisher);
        List<String> citations = entry.sources().stream().map(ContentError.Source::url).toList();
        if (!citations.isEmpty()) {
            ld.put("citation", citations);
        }
        try {
            return objectMapper.writeValueAsString(ld).replace("<", "\\u003c");
        } catch (Exception e) {
            log.warn("JSON-LD 직렬화 실패 - errorSlug: {}", entry.slug(), e);
            return null;
        }
    }

    /**
     * sitemap에 넣을 검증된 항목을 등록 순으로 조회한다. 수정일이 필요해 slug 대신 항목을 돌려준다.
     *
     * @return 검증된 항목 목록, 없으면 빈 리스트 반환
     */
    public List<ErrorEntryView> getVerifiedEntries() {
        return contentStore.errorEntries().stream()
                .filter(ErrorEntryView::verified)
                .toList();
    }
}