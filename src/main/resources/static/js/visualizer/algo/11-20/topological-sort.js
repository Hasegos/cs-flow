/**
 * 위상 정렬 — 2.5D 시각화
 *
 * 정점 A~F 여섯 개를 세 열로 놓고 Kahn 알고리즘으로 진입 차수가 0인 정점을 하나씩 꺼내 순서를 만든다.
 * 꺼낸 정점에서 나가는 간선이 강조되고, 맨 아래 줄에 큐와 결과가 적힌다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var GOALS = [
        '진입 차수가 0인 정점을 큐에 넣는다',
        '꺼낸 정점의 간선을 없애며 진입 차수를 줄인다',
        '새로 0이 된 정점을 이어 처리해 순서를 만든다'
    ];

    var STEPS = [
        {
            key: 'intro', name: '진입 차수·큐', kind: '원리', goal: 0,
            title: '진입 차수·큐',
            body: '위상 정렬은 방향 그래프의 정점을 모든 간선이 앞에서 뒤로 향하도록 한 줄로 세우는 것입니다. Kahn 알고리즘은 진입 차수(들어오는 간선 '
                + '수)가 0인 정점을 꺼내 결과에 넣고, 그 정점의 나가는 간선을 지우는 일을 반복합니다. 진입 차수는 A 0, B 0, C 2, D 1, E '
                + '2, F 1입니다. 진입 차수가 0인 A, B는 먼저 와야 할 정점이 없으므로 큐에 넣고 시작합니다.',
            edges: [[0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5]],
            deg: [0, 0, 2, 1, 2, 1], col: [0, 0, 0, 0, 0, 0], row1: [0, 1], row2: [], cur: -1,
            hud: [
                ['큐 (앞 → 뒤)', 'A, B', ''],
                ['결과', '—', ''],
                ['남은 간선', '6 개', '']
            ],
            wide: true
        },
        {
            key: 'step-1', name: 'A 처리', kind: '원리', goal: 0,
            title: 'A 처리',
            body: 'A를 큐 맨 앞에서 꺼내 결과에 넣습니다. A에서 나가는 간선을 지워 C의 진입 차수를 1 줄입니다. 0이 된 정점은 아직 없습니다.',
            edges: [[0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5]],
            deg: [0, 0, 1, 1, 2, 1], col: [2, 0, 0, 0, 0, 0], row1: [1], row2: [0], cur: 0,
            hud: [
                ['큐 (앞 → 뒤)', 'B', ''],
                ['결과', 'A', ''],
                ['남은 간선', '5 개', '']
            ],
            deltas: [
                ['-', 'A → C 간선 제거'],
                ['~', 'C 진입 차수: 2 → 1']
            ],
            wide: false
        },
        {
            key: 'step-2', name: 'B 처리', kind: '원리', goal: 0,
            title: 'B 처리',
            body: 'B를 큐 맨 앞에서 꺼내 결과에 넣습니다. B에서 나가는 간선을 지워 C, D의 진입 차수를 1씩 줄입니다. 진입 차수가 0이 된 C, D를 '
                + '큐 뒤에 넣습니다.',
            edges: [[0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5]],
            deg: [0, 0, 0, 0, 2, 1], col: [2, 2, 0, 0, 0, 0], row1: [2, 3], row2: [0, 1], cur: 1,
            hud: [
                ['큐 (앞 → 뒤)', 'C, D', ''],
                ['결과', 'A, B', ''],
                ['남은 간선', '3 개', '']
            ],
            deltas: [
                ['-', 'B → C, B → D 간선 제거'],
                ['+', 'C, D 를 큐에 넣음']
            ],
            wide: false
        },
        {
            key: 'step-3', name: 'C 처리', kind: '원리', goal: 1,
            title: 'C 처리',
            body: 'C를 큐 맨 앞에서 꺼내 결과에 넣습니다. C에서 나가는 간선을 지워 E의 진입 차수를 1 줄입니다. 0이 된 정점은 아직 없습니다.',
            edges: [[0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5]],
            deg: [0, 0, 0, 0, 1, 1], col: [2, 2, 2, 0, 0, 0], row1: [3], row2: [0, 1, 2], cur: 2,
            hud: [
                ['큐 (앞 → 뒤)', 'D', ''],
                ['결과', 'A, B, C', ''],
                ['남은 간선', '2 개', '']
            ],
            deltas: [
                ['-', 'C → E 간선 제거'],
                ['~', 'E 진입 차수: 2 → 1']
            ],
            wide: false
        },
        {
            key: 'step-4', name: 'D 처리', kind: '원리', goal: 1,
            title: 'D 처리',
            body: 'D를 큐 맨 앞에서 꺼내 결과에 넣습니다. D에서 나가는 간선을 지워 E, F의 진입 차수를 1씩 줄입니다. 진입 차수가 0이 된 E, F를 '
                + '큐 뒤에 넣습니다.',
            edges: [[0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5]],
            deg: [0, 0, 0, 0, 0, 0], col: [2, 2, 2, 2, 0, 0], row1: [4, 5], row2: [0, 1, 2, 3],
            cur: 3,
            hud: [
                ['큐 (앞 → 뒤)', 'E, F', ''],
                ['결과', 'A, B, C, D', ''],
                ['남은 간선', '0 개', '']
            ],
            deltas: [
                ['-', 'D → E, D → F 간선 제거'],
                ['+', 'E, F 를 큐에 넣음']
            ],
            wide: false
        },
        {
            key: 'step-5', name: 'E 처리', kind: '원리', goal: 1,
            title: 'E 처리',
            body: 'E를 큐 맨 앞에서 꺼내 결과에 넣습니다. 나가는 간선이 없어 줄일 진입 차수도 없습니다.',
            edges: [[0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5]],
            deg: [0, 0, 0, 0, 0, 0], col: [2, 2, 2, 2, 2, 0], row1: [5], row2: [0, 1, 2, 3, 4],
            cur: 4,
            hud: [
                ['큐 (앞 → 뒤)', 'F', ''],
                ['결과', 'A, B, C, D, E', ''],
                ['남은 간선', '0 개', '']
            ],
            deltas: [
                ['+', 'E 를 결과에 넣음']
            ],
            wide: false
        },
        {
            key: 'step-6', name: 'F 처리', kind: '원리', goal: 2,
            title: 'F 처리',
            body: 'F를 큐 맨 앞에서 꺼내 결과에 넣습니다. 나가는 간선이 없어 줄일 진입 차수도 없습니다.',
            edges: [[0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5]],
            deg: [0, 0, 0, 0, 0, 0], col: [2, 2, 2, 2, 2, 2], row1: [], row2: [0, 1, 2, 3, 4, 5],
            cur: 5,
            hud: [
                ['큐 (앞 → 뒤)', '비어 있음', ''],
                ['결과', 'A ~ F', ''],
                ['남은 간선', '0 개', '']
            ],
            deltas: [
                ['+', 'F 를 결과에 넣음']
            ],
            wide: false
        },
        {
            key: 'done', name: '순서 완성', kind: '정리', goal: 2,
            title: '순서 완성',
            body: '정리 — 큐가 비었고 결과에 정점 6개가 모두 들어갔습니다. 결과 A, B, C, D, E, F 순서에서 모든 간선이 앞쪽 정점에서 뒤쪽 '
                + '정점으로 향합니다. 정점과 간선을 한 번씩 처리하므로 O(V + E)입니다. 큐에서 꺼내는 순서가 달라지면 다른 올바른 순서도 나올 수 '
                + '있습니다.',
            edges: [[0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [3, 5]],
            deg: [0, 0, 0, 0, 0, 0], col: [2, 2, 2, 2, 2, 2], row1: [], row2: [0, 1, 2, 3, 4, 5],
            cur: -1,
            hud: [
                ['큐 (앞 → 뒤)', '비어 있음', ''],
                ['결과', 'A, B, C, D, E, F', 'good'],
                ['남은 간선', '0 개', '']
            ],
            deltas: [
                ['+', '정점 6 개가 모두 결과에'],
                ['~', '정점과 간선을 한 번씩: O(V + E)']
            ],
            wide: true
        }
    ];

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '위상 정렬',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '남은 정점 · 지금 지우는 간선' },
            { tone: 'ok', text: '결과에 넣은 정점' }
        ],

        /**
         * 정점 여섯 개와 간선을 그린다. 꺼낸 정점의 나가는 간선은 진하게, 처리가 끝난 정점의 간선은 옅게 보인다.
         * 정점 아래에 남은 진입 차수가, 맨 아래에 큐와 결과가 적힌다.
         *
         * @param svg 그릴 SVG 루트
         * @param s 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, s, prev, t, k) {

            /**
             * 정점 블록 하나와 이름을 그린다. 꺼낸 정점은 솟아오르고, 처리가 끝난 정점은 초록으로 칠한다.
             *
             * @param p 중심 좌표 [x, y]
             * @param value 정점 이름 (A~F)
             * @param hot 지금 꺼낸 정점이면 true
             * @param done 처리가 끝난 정점이면 true
             */
            function node(p, value, hot, done) {
                var hw = Math.max(24, k.textW(String(value), 10) / 2 + 10);
                k.box(svg, {
                    cx: p[0], cy: p[1], hw: hw, hh: 16, body: 28, tone: done ? 'ok' : 'accent',
                    state: hot ? 'now' : done ? 'done' : 'idle', rise: hot ? 5 * k.ez(t) : 0
                });
                k.text(svg, { x: p[0], y: p[1], text: String(value), size: 10, bold: true });
            }

            /**
             * 정점 아래에 진입 차수 글을 적는다. 210 보다 길면 줄을 바꾼다.
             *
             * @param x 글 가운데 x
             * @param y 글 가운데 y
             * @param value 적을 글
             */
            function label(x, y, value) {
                k.text(svg, { x: x, y: y, text: value, size: 10, plate: true, wrap: 210 });
            }

            var pos = [
                [-270, -120],
                [-270, 120],
                [0, -120],
                [0, 120],
                [270, -120],
                [270, 120]
            ];
            var i,
                e,
                from,
                to,
                dx,
                dy,
                cut,
                cur,
                queue = '',
                order = '';
            for (i = 0; i < s.edges.length; i++) {
                e = s.edges[i];
                from = pos[e[0]];
                to = pos[e[1]];
                cur = e[0] === s.cur;
                dx = to[0] - from[0];
                dy = to[1] - from[1];
                cut = 34 / Math.hypot(dx, dy);
                k.link(svg, {
                    x1: from[0] + dx * cut, y1: from[1] + dy * cut, x2: to[0] - dx * cut,
                    y2: to[1] - dy * cut, tone: cur ? 'accent' : 'calm',
                    op: s.col[e[0]] === 2 && !cur ? 0.12 : 0.6, ring: cur ? 'accent' : 'calm',
                    t: cur ? t : null
                });
            }
            for (i = 0; i < 6; i++) {
                node(
                    pos[i],
                    String.fromCharCode(65 + i),
                    i === s.cur || (prev && s.deg[i] !== prev.deg[i]),
                    s.col[i] === 2
                );
                label(pos[i][0], pos[i][1] + 70, '진입 ' + s.deg[i]);
            }
            for (i = 0; i < s.row1.length; i++) queue += String.fromCharCode(65 + s.row1[i]) + ' ';
            for (i = 0; i < s.row2.length; i++) order += String.fromCharCode(65 + s.row2[i]) + ' ';
            k.mark(
                k.text(svg, {
                    x: 0, y: 230, text: '큐: ' + (queue || '비었음') + ' · 결과: ' + (order || '없음'),
                    size: 11, plate: true, wrap: 540
                }),
                'label'
            );
        }
    });
})();