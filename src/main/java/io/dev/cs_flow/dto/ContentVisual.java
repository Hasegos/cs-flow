package io.dev.cs_flow.dto;

/**
 * 콘텐츠 JSON의 토픽 시각화 정보. 토픽 파일의 {@code visual}에 들어간다.
 *
 * @param key 시각화 파일 키 (DB {@code js_file_key} 그대로, 예: arch/1-10/cache-memory)
 */
public record ContentVisual(
        String key
) {
}