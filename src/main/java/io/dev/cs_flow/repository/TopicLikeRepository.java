package io.dev.cs_flow.repository;

import io.dev.cs_flow.model.TopicLike;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * 토픽 추천(TopicLike) 엔티티에 대한 데이터 접근 계층.
 */
public interface TopicLikeRepository extends JpaRepository<TopicLike, Long> {

    /**
     * 방문자가 토픽에 추천했는지 확인한다.
     *
     * @param topicSlug 토픽 영문 식별자
     * @param visitorId 익명 방문자 식별자
     * @return 추천했으면 true
     */
    boolean existsByTopicSlugAndVisitorId(String topicSlug, String visitorId);

    /**
     * 방문자의 추천을 지운다.
     *
     * @param topicSlug 토픽 영문 식별자
     * @param visitorId 익명 방문자 식별자
     * @return 지운 행 수
     */
    @Modifying
    @Query(value = "DELETE FROM topic_like WHERE topic_slug = :topicSlug AND visitor_id = :visitorId",
            nativeQuery = true)
    int deleteLike(@Param("topicSlug") String topicSlug, @Param("visitorId") String visitorId);

    /**
     * 방문자의 추천을 넣는다. 같은 추천이 이미 있으면 넣지 않는다.
     *
     * @param topicSlug 토픽 영문 식별자
     * @param visitorId 익명 방문자 식별자
     * @return 넣은 행 수 (이미 있으면 0)
     */
    @Modifying
    @Query(value = """
            INSERT INTO topic_like (topic_slug, visitor_id, created_at)
            VALUES (:topicSlug, :visitorId, CURRENT_TIMESTAMP)
            ON CONFLICT DO NOTHING
            """, nativeQuery = true)
    int insertLike(@Param("topicSlug") String topicSlug, @Param("visitorId") String visitorId);

    /**
     * 토픽의 추천 수를 센다.
     *
     * @param topicSlug 토픽 영문 식별자
     * @return 추천 수
     */
    long countByTopicSlug(String topicSlug);
}