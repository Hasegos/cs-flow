package io.dev.cs_flow.service;

import io.dev.cs_flow.dto.InterviewQuestionData;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * 브라우저가 쓸 면접 질문 데이터를 돌려주는 서비스.
 * <p>
 * 면접 계획은 브라우저에서 계산한다. 그래서 질문 전체를 한 번 내려보내고, 그 뒤로는 서버를 부르지 않는다.
 * 콘텐츠 JSON({@link ContentStore})에서 기동 때 만들어 둔 목록을 그대로 쓴다.
 * </p>
 */
@Service
@RequiredArgsConstructor
public class InterviewDataService {

    private final ContentStore contentStore;

    /**
     * 면접 질문 전체를 돌려준다.
     *
     * @return 면접 질문 목록(수정할 수 없다)
     */
    public List<InterviewQuestionData> questions() {
        return contentStore.interviewData();
    }

    /**
     * 질문 데이터가 바뀌었는지 가리는 값을 돌려준다. 질문 JSON 주소 뒤에 붙여 브라우저 캐시를 깬다.
     * <p>
     * 질문 · 답변 · 키워드 중 하나라도 바뀌면 값이 달라지도록 목록 전체의 해시를 쓴다.
     * </p>
     *
     * @return 데이터 판 이름 (16진수 해시)
     */
    public String version() {
        return Integer.toHexString(questions().hashCode());
    }
}