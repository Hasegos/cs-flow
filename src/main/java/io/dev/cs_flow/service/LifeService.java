package io.dev.cs_flow.service;

import io.dev.cs_flow.common.exception.NotFoundException;
import io.dev.cs_flow.dto.LifeInfo;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

/**
 * 일상 속 CS 화면 목록을 관리하는 서비스. 새 편은 목록 맨 앞에 한 줄을 더하고 {@code life/{slug}} 템플릿을 만든다.
 */
@Service
public class LifeService {

    private static final List<LifeInfo> ITEMS = List.of(
            new LifeInfo("ram",
                    "램이 90%인데 왜 멀쩡할까?",
                    "빈 램과 모자란 램은 달라요. 앱을 켜고 끄며 확인해요.",
                    "램이 90%인데 왜 멀쩡할까? 캐시와 스왑 | CS Flow",
                    "램이 거의 찼다고 바로 모자란 것은 아닙니다. 캐시는 자리가 필요하면 바로 비켜 주고, "
                            + "SSD 로 밀려난 앱을 다시 부를 때 버벅입니다. 앱을 켜고 끄며 직접 확인해 보세요.",
                    LocalDate.of(2026, 12, 29)),
            new LifeInfo("trash",
                    "휴지통을 비우면 정말 지워질까?",
                    "비우기 · 빠른 포맷 · 전체 포맷 뒤에 복구해 봐요.",
                    "휴지통 비우면 정말 지워질까? 복구와 포맷 | CS Flow",
                    "휴지통을 비우거나 빠른 포맷을 해도 HDD 의 파일 내용은 덮어쓰기 전까지 남아 있습니다. "
                            + "버리기 · 비우기 · 복구 · 포맷을 직접 눌러 보고, 팔기 전에 할 일을 확인하세요.",
                    LocalDate.of(2026, 12, 29)));

    /**
     * 전체 목록을 최신 편부터 반환한다.
     *
     * @return 화면 목록
     */
    public List<LifeInfo> items() {
        return ITEMS;
    }

    /**
     * 가장 최근 편을 반환한다.
     *
     * @return 최신 화면
     */
    public LifeInfo latest() {
        return ITEMS.get(0);
    }

    /**
     * slug 에 해당하는 화면을 반환한다.
     *
     * @param slug 영문 식별자
     * @return 화면 정보
     * @throws NotFoundException 그런 화면이 없을 때
     */
    public LifeInfo get(String slug) {
        return ITEMS.stream()
                .filter(item -> item.slug().equals(slug))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("존재하지 않는 화면입니다. slug: " + slug));
    }
}