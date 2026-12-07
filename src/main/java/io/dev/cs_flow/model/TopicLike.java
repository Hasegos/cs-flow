package io.dev.cs_flow.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 토픽 추천(좋아요) 엔티티.
 * <p>
 * 로그인 없이 익명 {@code visitor_id}(쿠키) 기준으로 토픽당 1회만 존재하도록
 * {@code (topic_slug, visitor_id)} 유니크 제약을 건다. 취소(추천 해제)는 레코드를 삭제한다.
 * 삽입 · 삭제는 네이티브 쿼리로 처리하므로 이 엔티티는 Java 코드에서 직접 생성하지 않는다.
 * </p>
 */
@Entity
@Getter
@Table(name = "topic_like", uniqueConstraints = @UniqueConstraint(
        name = "ux_topic_like_slug_visitor", columnNames = {"topic_slug", "visitor_id"}))
@NoArgsConstructor
public class TopicLike {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Column(name = "topic_slug", nullable = false, length = 100)
    private String topicSlug;

    @Column(name = "visitor_id", nullable = false, length = 36)
    private String visitorId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}