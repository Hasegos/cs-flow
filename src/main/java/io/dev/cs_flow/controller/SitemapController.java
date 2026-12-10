package io.dev.cs_flow.controller;

import io.dev.cs_flow.service.SitemapService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ResponseBody;

import java.nio.charset.StandardCharsets;

/**
 * 사이트맵 · RSS · llms.txt 요청을 처리하는 컨트롤러.
 * <p>
 * 검색 엔진에 제출할 sitemap.xml · rss.xml 과 AI 검색 · 답변 엔진용 llms.txt 를 동적으로 생성한다.
 * 본문은 {@link SitemapService}가 만들고 컨트롤러는 응답만 맡는다.
 * </p>
 */
@Controller
@RequiredArgsConstructor
public class SitemapController {

    private final SitemapService sitemapService;

    /**
     * sitemap.xml을 생성하여 반환한다.
     *
     * @return XML 형식의 사이트맵 문자열
     */
    @GetMapping(value = "/sitemap.xml", produces = MediaType.APPLICATION_XML_VALUE)
    @ResponseBody
    public String sitemap() {
        return sitemapService.buildXml();
    }

    /**
     * rss.xml 을 생성하여 반환한다.
     *
     * @return RSS 2.0 응답
     */
    @GetMapping("/rss.xml")
    public ResponseEntity<String> rss() {
        return ResponseEntity.ok()
                .contentType(new MediaType(MediaType.APPLICATION_RSS_XML, StandardCharsets.UTF_8))
                .body(sitemapService.buildRss());
    }

    /**
     * llms.txt 를 생성하여 반환한다.
     * <p>
     * 형식을 미리 정해 두므로 {@code Accept: text/html} 만 보내는 봇에게도 406 없이 내준다.
     * </p>
     *
     * @return 일반 텍스트(Markdown) 응답
     */
    @GetMapping("/llms.txt")
    public ResponseEntity<String> llmsTxt() {
        return ResponseEntity.ok()
                .contentType(new MediaType(MediaType.TEXT_PLAIN, StandardCharsets.UTF_8))
                .body(sitemapService.buildLlmsTxt());
    }
}