package io.dev.cs_flow.service;

import io.dev.cs_flow.common.util.SiteUrls;
import io.dev.cs_flow.dto.ErrorEntryView;
import io.dev.cs_flow.dto.LifeInfo;
import io.dev.cs_flow.dto.SubjectView;
import io.dev.cs_flow.dto.TopicInfo;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 사이트맵 · RSS · llms.txt 생성에 필요한 비즈니스 로직을 처리하는 서비스.
 * <p>
 * 콘텐츠 JSON({@link ContentStore})의 공개된 토픽과 검증된 에러 항목으로 sitemap.xml · rss.xml · llms.txt 본문을 만든다.
 * 메모리에 이미 있으므로 따로 캐시하지 않는다.
 * </p>
 */
@Service
@RequiredArgsConstructor
public class SitemapService {

    private static final String CHANGE_FREQ_WEEKLY  = "weekly";
    private static final String CHANGE_FREQ_MONTHLY = "monthly";
    private static final String CHANGE_FREQ_YEARLY  = "yearly";

    private static final String SLUG_PATTERN = "^[a-z0-9\\-]+$";
    private static final ZoneOffset KOREA = ZoneOffset.ofHours(9);

    private final ContentStore contentStore;
    private final ErrorEntryService errorEntryService;
    private final LifeService lifeService;

    /**
     * sitemap.xml 본문을 만든다.
     * <p>
     * 홈, 정적 안내 페이지(소개 · 이용 가이드 · 개인정보처리방침 · 이용약관), 일상 속 CS 목록과 각 편, 공개된 과목 홈 페이지, 공개된 토픽 개별 페이지 URL을 담는다.
     * 에러 사전은 검증된 항목이 있을 때만 목록 페이지, 색인 가능한 분류 페이지, 검증된 항목 URL을 담는다.
     * </p>
     *
     * @return XML 형식의 사이트맵 문자열
     */
    public String buildXml() {
        List<TopicInfo> topics = contentStore.topics();

        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>");
        sb.append("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">");

        sb.append(url(SiteUrls.BASE + "/", newestOf(topics), CHANGE_FREQ_WEEKLY, "1.0"));

        sb.append(url(SiteUrls.BASE + "/about",   null, CHANGE_FREQ_YEARLY, "0.5"));
        sb.append(url(SiteUrls.BASE + "/guide",   null, CHANGE_FREQ_YEARLY, "0.5"));
        sb.append(url(SiteUrls.BASE + "/privacy", null, CHANGE_FREQ_YEARLY, "0.3"));
        sb.append(url(SiteUrls.BASE + "/terms",   null, CHANGE_FREQ_YEARLY, "0.3"));

        sb.append(url(SiteUrls.BASE + "/life", lifeService.latest().updatedOn(), CHANGE_FREQ_WEEKLY, "0.6"));
        lifeService.items().forEach(item -> sb.append(url(SiteUrls.BASE + item.path(),
                item.updatedOn(), CHANGE_FREQ_MONTHLY, "0.7")));

        topics.stream()
                .map(t -> t.subject().slug())
                .distinct()
                .filter(slug -> slug.matches(SLUG_PATTERN))
                .forEach(slug -> sb.append(url(SiteUrls.BASE + "/" + slug, subjectUpdatedOn(topics, slug),
                        CHANGE_FREQ_WEEKLY, "0.8")));

        topics.stream()
                .filter(t -> t.subject().slug().matches(SLUG_PATTERN)
                        && t.slug().matches(SLUG_PATTERN))
                .forEach(t -> sb.append(url(
                        SiteUrls.BASE + "/" + t.subject().slug() + "/" + t.slug(),
                        t.updatedOn(), CHANGE_FREQ_MONTHLY, "0.7")));

        appendErrorEntries(sb);

        sb.append("</urlset>");
        return sb.toString();
    }

    /**
     * rss.xml 본문을 만든다 (RSS 2.0).
     * <p>
     * 공개된 토픽을 최근에 고친 순서로 담는다. 네이버 서치어드바이저에 제출하는 용도다.
     * </p>
     *
     * @return XML 형식의 RSS 문자열
     */
    public String buildRss() {
        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>");
        sb.append("<rss version=\"2.0\"><channel>");
        sb.append("<title>CS Flow</title>");
        sb.append("<link>").append(SiteUrls.BASE).append("/</link>");
        sb.append("<description>CS 전공 지식을 시각화로 눌러 보며 익히는 학습 사이트</description>");
        sb.append("<language>ko</language>");

        contentStore.topics().stream()
                .filter(t -> t.subject().slug().matches(SLUG_PATTERN)
                        && t.slug().matches(SLUG_PATTERN))
                .sorted(Comparator.comparing(TopicInfo::updatedOn).reversed())
                .forEach(t -> {
                    String link = SiteUrls.BASE + "/" + t.subject().slug() + "/" + t.slug();
                    sb.append("<item>")
                            .append("<title>").append(escapeXml(t.title())).append("</title>")
                            .append("<link>").append(link).append("</link>")
                            .append("<guid>").append(link).append("</guid>")
                            .append("<description>").append(escapeXml(t.metaDescription())).append("</description>")
                            .append("<pubDate>")
                            .append(t.updatedOn().atStartOfDay(KOREA).format(DateTimeFormatter.RFC_1123_DATE_TIME))
                            .append("</pubDate>")
                            .append("</item>");
                });

        sb.append("</channel></rss>");
        return sb.toString();
    }

    /**
     * llms.txt 본문을 만든다 (https://llmstxt.org 형식의 Markdown).
     * <p>
     * AI 검색 · 답변 엔진이 사이트 구조를 한 번에 읽도록, 사이트 소개 뒤에 공개된 과목마다 토픽 링크와 설명을
     * 과목 안 순서대로 담고 끝에 부가 페이지를 담는다. 에러 사전은 검증된 항목이 있을 때만 담는다.
     * </p>
     *
     * @return Markdown 형식의 llms.txt 문자열
     */
    public String buildLlmsTxt() {
        List<SubjectView> subjects = contentStore.subjects().stream()
                .filter(s -> s.slug().matches(SLUG_PATTERN))
                .filter(s -> !contentStore.topicsOf(s.slug()).isEmpty())
                .toList();

        StringBuilder sb = new StringBuilder();
        sb.append("# CS Flow\n\n");
        sb.append("> CS 전공 지식(")
                .append(subjects.stream().map(SubjectView::name).collect(Collectors.joining(" · ")))
                .append(")을 2.5D 시각화로 단계별로 돌려 보며 익히는 한국어 학습 사이트. ")
                .append("토픽마다 큰 그림 · 작동 원리 · 퀴즈 세 탭으로 나뉜다.\n");

        for (SubjectView subject : subjects) {
            sb.append("\n## ").append(subject.name()).append("\n\n");
            contentStore.topicsOf(subject.slug()).stream()
                    .filter(t -> t.slug().matches(SLUG_PATTERN))
                    .forEach(t -> sb.append(link(llmsTitle(t),
                            SiteUrls.BASE + "/" + subject.slug() + "/" + t.slug(),
                            t.metaDescription())));
        }

        sb.append("\n## Optional\n\n");
        if (!errorEntryService.getVerifiedEntries().isEmpty()) {
            sb.append(link("에러 사전", SiteUrls.BASE + "/errors", "자주 만나는 개발 에러의 원인과 해결 방법"));
        }
        sb.append(link("소개", SiteUrls.BASE + "/about", null));
        sb.append(link("이용 가이드", SiteUrls.BASE + "/guide", null));
        return sb.toString();
    }

    /**
     * llms.txt 에 쓸 토픽 이름을 만든다. 다른 표기나 하위 용어가 있으면 괄호로 붙인다.
     *
     * @param topic 토픽
     * @return 토픽 이름
     */
    private static String llmsTitle(TopicInfo topic) {
        return topic.searchTerms().isEmpty()
                ? topic.title()
                : topic.title() + " (" + String.join(", ", topic.searchTerms()) + ")";
    }

    /**
     * llms.txt 의 링크 한 줄을 만든다.
     *
     * @param title       링크 글자
     * @param url         주소
     * @param description 설명, 없으면 null (설명 없이 만든다)
     * @return {@code - [제목](주소): 설명} 형식의 한 줄
     */
    private static String link(String title, String url, String description) {
        String line = "- [" + title + "](" + url + ")";
        boolean blank = description == null || description.isBlank();
        return (blank ? line : line + ": " + description) + "\n";
    }

    /**
     * 검증된 에러 사전 URL을 사이트맵에 덧붙인다. 검증된 항목이 없으면 아무것도 덧붙이지 않는다.
     *
     * @param sb 사이트맵 본문
     */
    private void appendErrorEntries(StringBuilder sb) {
        List<ErrorEntryView> entries = errorEntryService.getVerifiedEntries().stream()
                .filter(e -> e.slug().matches(SLUG_PATTERN))
                .toList();
        if (entries.isEmpty()) {
            return;
        }

        sb.append(url(SiteUrls.BASE + "/errors", newestErrorOf(entries), CHANGE_FREQ_WEEKLY, "0.6"));

        errorEntryService.getCategories().stream()
                .filter(c -> c.indexable() && c.category().matches(SLUG_PATTERN))
                .forEach(c -> sb.append(url(SiteUrls.BASE + "/errors/category/" + c.category(),
                        categoryUpdatedOn(entries, c.category()), CHANGE_FREQ_WEEKLY, "0.6")));

        entries.forEach(e -> sb.append(url(SiteUrls.BASE + "/errors/" + e.slug(),
                errorUpdatedOn(e), CHANGE_FREQ_MONTHLY, "0.6")));
    }

    /**
     * 토픽 목록에서 가장 늦게 고친 날을 돌려준다.
     *
     * @param topics 토픽 목록
     * @return 가장 늦은 수정일, 목록이 비면 null
     */
    private LocalDate newestOf(List<TopicInfo> topics) {
        return topics.stream()
                .map(TopicInfo::updatedOn)
                .max(Comparator.naturalOrder())
                .orElse(null);
    }

    /**
     * 한 과목에 속한 토픽 중 가장 늦게 고친 날을 돌려준다.
     *
     * @param topics 공개된 토픽 전체
     * @param slug   과목 slug
     * @return 가장 늦은 수정일, 토픽이 없으면 null
     */
    private LocalDate subjectUpdatedOn(List<TopicInfo> topics, String slug) {
        return topics.stream()
                .filter(t -> t.subject().slug().equals(slug))
                .map(TopicInfo::updatedOn)
                .max(Comparator.naturalOrder())
                .orElse(null);
    }

    /**
     * 에러 항목 목록에서 가장 늦게 고친 날을 돌려준다.
     *
     * @param entries 에러 항목 목록
     * @return 가장 늦은 수정일, 목록이 비면 null
     */
    private LocalDate newestErrorOf(List<ErrorEntryView> entries) {
        return entries.stream()
                .map(SitemapService::errorUpdatedOn)
                .max(Comparator.naturalOrder())
                .orElse(null);
    }

    /**
     * 한 분류에 속한 에러 항목 중 가장 늦게 고친 날을 돌려준다.
     *
     * @param entries  검증된 에러 항목 전체
     * @param category 분류 slug
     * @return 가장 늦은 수정일, 항목이 없으면 null
     */
    private LocalDate categoryUpdatedOn(List<ErrorEntryView> entries, String category) {
        return entries.stream()
                .filter(e -> category.equals(e.category()))
                .map(SitemapService::errorUpdatedOn)
                .max(Comparator.naturalOrder())
                .orElse(null);
    }

    /**
     * 에러 항목의 수정일을 돌려준다. 재현 확인일이 있으면 그것을, 없으면 작성일을 쓴다.
     *
     * @param entry 에러 항목
     * @return 수정일
     */
    private static LocalDate errorUpdatedOn(ErrorEntryView entry) {
        return entry.verifiedOn() == null ? entry.createdOn() : entry.verifiedOn();
    }

    /**
     * 단일 {@code <url>} XML 블록을 만든다.
     *
     * @param loc        페이지 URL
     * @param lastmod    마지막 수정일, 없으면 null (태그를 빼고 만든다)
     * @param changefreq 변경 빈도 (daily / weekly / monthly / yearly 등)
     * @param priority   우선순위 (0.0 ~ 1.0)
     * @return XML 형식의 url 블록 문자열
     */
    private String url(String loc, LocalDate lastmod, String changefreq, String priority) {
        return "<url>"
                + "<loc>" + escapeXml(loc) + "</loc>"
                + (lastmod == null ? "" : "<lastmod>" + lastmod + "</lastmod>")
                + "<changefreq>" + changefreq + "</changefreq>"
                + "<priority>" + priority + "</priority>"
                + "</url>";
    }

    /**
     * XML 특수문자를 이스케이프 처리한다.
     * <p>
     * slug에 예기치 않은 특수문자가 포함될 경우 XML 파싱 오류를 방지한다.
     * </p>
     *
     * @param value 이스케이프할 문자열
     * @return 이스케이프 처리된 문자열
     */
    private String escapeXml(String value) {
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }
}