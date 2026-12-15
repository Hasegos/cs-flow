package io.dev.cs_flow.repository;

import io.dev.cs_flow.model.TopicView;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;

/**
 * 토픽 방문(TopicView) 엔티티에 대한 데이터 접근 계층.
 */
public interface TopicViewRepository extends JpaRepository<TopicView, Long> {

    /**
     * 오늘 날짜 기준으로 해당 방문자의 조회 기록이 없을 때만 삽입한다.
     *
     * @param topicSlug 토픽 영문 식별자
     * @param visitorId 익명 방문자 식별자
     * @return 새로 삽입되었으면 1, 이미 오늘 조회한 기록이 있으면 0
     */
    @Modifying
    @Query(value = """
            INSERT INTO topic_view (topic_slug, visitor_id, viewed_date)
            VALUES (:topicSlug, :visitorId, CURRENT_DATE)
            ON CONFLICT (topic_slug, visitor_id, viewed_date) DO NOTHING
            """, nativeQuery = true)
    int recordViewIfNew(@Param("topicSlug") String topicSlug, @Param("visitorId") String visitorId);

    /**
     * 기준일보다 앞선 조회 기록을 지운다.
     *
     * @param cutoff 남길 가장 이른 날짜
     * @return 지운 행 수
     */
    @Modifying
    @Query("DELETE FROM TopicView v WHERE v.viewedDate < :cutoff")
    int deleteViewedBefore(@Param("cutoff") LocalDate cutoff);
}