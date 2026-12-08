package io.dev.cs_flow.service;

import io.dev.cs_flow.dto.QuizQuestionView;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * 토픽별 퀴즈 관련 비즈니스 로직을 처리하는 서비스.
 * <p>
 * 문항 목록 조회를 담당한다. 서버 없이도 풀리도록 문항에 정답을 담아 보내고 채점은 브라우저(quiz.js)가 한다.
 * </p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class QuizService {

    private final ContentStore contentStore;

    /**
     * 토픽 slug에 해당하는 퀴즈 문항 목록(정답 포함)을 출제 순서대로 조회한다.
     *
     * @param topicSlug 토픽 영문 식별자
     * @return 출제 순서로 정렬된 문항 목록, 없으면 빈 리스트 반환
     */
    public List<QuizQuestionView> getQuestions(String topicSlug){
        log.debug("퀴즈 문항 목록 조회 - topicSlug: {}", topicSlug);
        return contentStore.quizzes(topicSlug);
    }
}