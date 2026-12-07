package io.dev.cs_flow.common.util;

import org.springframework.core.io.ClassPathResource;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 링크 미리보기(OG) 카드 이미지의 URL을 구하는 유틸. 이미지는 {@code scripts/gen_og_images.py}가 만든다.
 * <p>
 * 이미지는 jar 안에 있어 실행 중에 바뀌지 않으므로, 경로마다 파일이 있는지 한 번만 찾고 기억한다.
 * 경로는 서비스가 실제 토픽 · 과목 · 에러 항목 · 분류를 찾은 뒤에만 만들어지므로 개수가 콘텐츠 수를 넘지 않는다.
 * </p>
 */
public final class OgImages {

    private static final Map<String, Boolean> EXISTS = new ConcurrentHashMap<>();

    /**
     * 인스턴스 생성을 막는다.
     */
    private OgImages() {
    }

    /**
     * 페이지의 카드 이미지 URL을 돌려준다.
     *
     * @param group 과목 slug, 에러 사전이면 {@code errors}
     * @param slug  토픽 · 에러 항목 slug, 목록 페이지면 {@code _index} 또는 {@code _category-분류}
     * @return 절대 URL, 이미지 파일이 아직 없으면 null (head 조각이 기본 이미지로 대체한다)
     */
    public static String url(String group, String slug) {
        String path = "/img/og/" + group + "/" + slug + ".png";
        boolean exists = EXISTS.computeIfAbsent(path, p -> new ClassPathResource("static" + p).exists());
        return exists ? SiteUrls.BASE + path : null;
    }
}