package io.dev.cs_flow.controller;

import io.dev.cs_flow.dto.LifeInfo;
import io.dev.cs_flow.dto.PageMeta;
import io.dev.cs_flow.service.LifeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * 일상에서 겪는 일을 CS 지식으로 풀어 보는 화면 요청을 처리하는 컨트롤러.
 */
@Controller
@RequiredArgsConstructor
public class LifeController {

    private final LifeService lifeService;

    /**
     * 일상 속 CS 목록 화면을 반환한다.
     *
     * @param model 뷰에 전달할 데이터 모델
     * @return {@code life/list} 뷰 이름
     */
    @GetMapping("/life")
    public String list(Model model) {
        model.addAttribute("items", lifeService.items());
        model.addAttribute("meta", PageMeta.of("/life", "일상 속 CS | 컴퓨터 쓰다 궁금한 것 눌러 보기 - CS Flow",
                "휴지통을 비우면 지워질까, 램이 90%인데 왜 멀쩡할까. 컴퓨터를 쓰다 궁금했던 것을 "
                        + "그림을 직접 눌러 보며 확인합니다.", false));
        model.addAttribute("currentPage", "life");
        return "life/list";
    }

    /**
     * 일상 속 CS 한 편을 반환한다.
     *
     * @param slug  영문 식별자
     * @param model 뷰에 전달할 데이터 모델
     * @return {@code life/{slug}} 뷰 이름
     */
    @GetMapping("/life/{slug:[a-z0-9\\-]+}")
    public String detail(@PathVariable String slug, Model model) {
        LifeInfo item = lifeService.get(slug);
        model.addAttribute("meta", PageMeta.of(item.path(), item.pageTitle(), item.description(), false));
        model.addAttribute("currentPage", "life");
        return "life/" + item.slug();
    }
}