/**
 * CDN — 2.5D 시각화
 *
 * 사용자 · 엣지 · 오리진을 한 줄로 놓고, 캐시 미스(오리진까지 갔다 와 캐싱)와
 * 캐시 히트(엣지에서 바로 응답)를 차례로 보인다. 엣지 아래 캐시 칸이 비었다가 채워진다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HW = 70, HH = 39;

    var NODES = {
        USER: {
            name: 'USER', note: '브라우저', tone: 'accent', icon: 'chip', cx: -250, cy: 0
        },
        EDGE: {
            name: 'EDGE', note: 'CDN 엣지', tone: 'ok', icon: 'stack', cx: 0, cy: 0
        },
        ORIGIN: { name: 'ORIGIN', note: '오리진 서버', tone: 'warn', icon: 'disk', cx: 250, cy: 0 }
    };

    var ORDER = ['USER', 'EDGE', 'ORIGIN'];
    var SLOT = { cx: 0, cy: 160, hw: 75, hh: 22 };

    var GOALS = [
        '엣지가 오리진 앞에서 콘텐츠 사본을 들고 있다는 것',
        '캐시 미스일 때 오리진까지 갔다 와 캐싱하는 순서',
        '캐시 히트가 오리진 요청 없이 끝나는 이유'
    ];

    var STEPS = [
        {
            key: 'intro', name: '구조', kind: '원리', goal: 0,
            title: '사용자와 오리진 사이에 엣지를 둡니다',
            body: 'CDN 은 전 세계에 흩어진 <code>엣지 서버</code>가 오리진의 콘텐츠를 사본으로 들고 있다가 '
                + '사용자에게 가장 가까운 곳에서 대신 응답합니다. 처음에 엣지의 캐시 칸은 비어 있습니다.',
            now: ['USER', 'EDGE', 'ORIGIN'], flow: [], cache: 0, fx: null,
            hud: [
                ['엣지 캐시', '비어 있음', ''],
                ['오리진 요청', '0 회', ''],
                ['응답 위치', '—', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '거리는 줄일 수 없으니, 콘텐츠를 사용자 가까이로 옮깁니다.'
            },
            wide: true
        },
        {
            key: 'user_to_edge', name: '사용자 요청', kind: '원리', goal: 0,
            title: '요청은 가장 가까운 엣지로 갑니다',
            body: '브라우저가 <code>image.png</code> 를 요청합니다. DNS 응답이나 애니캐스트 라우팅이 '
                + '사용자를 가장 가까운 엣지 서버로 이끕니다.',
            now: ['EDGE'],
            flow: [['USER', 'EDGE', 'GET /image.png', 'accent', 0, 0.8]],
            cache: 0, fx: null,
            hud: [
                ['엣지 캐시', '비어 있음', ''],
                ['오리진 요청', '0 회', ''],
                ['응답 위치', '—', '']
            ],
            deltas: [
                ['+', '요청이 엣지에 도착']
            ]
        },
        {
            key: 'miss', name: '캐시 미스', kind: '트레이드오프', goal: 1,
            title: '엣지에 사본이 없습니다 (MISS)',
            body: '엣지가 캐시 칸을 찾아보니 비어 있습니다. 사본이 없거나 TTL 이 지난 경우입니다. '
                + '이 요청은 오리진까지 가야 하고, 응답에는 <code>X-Cache: MISS</code> 가 붙습니다.',
            now: ['EDGE', 'SLOT'], flow: [], cache: 0, fx: 'miss',
            hud: [
                ['엣지 캐시', '없음 (MISS)', 'warn'],
                ['오리진 요청', '0 회', ''],
                ['응답 위치', '—', '']
            ],
            deltas: [
                ['-', '엣지에서 바로 답할 수 없음']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '미스는 엣지를 한 번 더 거치는 길이라 CDN 을 안 쓸 때보다 오히려 늦을 수 있습니다.'
            }
        },
        {
            key: 'edge_to_origin', name: '오리진 요청', kind: '원리', goal: 1,
            title: '엣지가 오리진에 대신 요청합니다',
            body: '엣지가 같은 요청을 오리진 서버에 전달합니다. 오리진과 엣지 사이 연결은 계속 열어 두기 때문에 '
                + '매번 새로 맺는 비용은 들지 않습니다.',
            now: ['ORIGIN'],
            flow: [['EDGE', 'ORIGIN', 'GET /image.png (전달)', 'warn', 0, 0.8]],
            cache: 0, fx: null,
            hud: [
                ['엣지 캐시', '없음 (MISS)', 'warn'],
                ['오리진 요청', '1 회', 'warn'],
                ['응답 위치', '—', '']
            ],
            deltas: [
                ['~', '오리진 요청: 0 → 1 회']
            ]
        },
        {
            key: 'origin_to_edge', name: '오리진 응답', kind: '원리', goal: 1,
            title: '오리진이 콘텐츠와 TTL 을 돌려줍니다',
            body: '오리진이 <code>200 OK</code> 와 함께 <code>Cache-Control: max-age=86400</code> 를 보냅니다. '
                + '이 헤더가 엣지가 사본을 얼마나 들고 있을지(TTL)를 정합니다.',
            now: ['EDGE'],
            flow: [['ORIGIN', 'EDGE', '200 OK + max-age=86400', 'ok', 0, 0.8]],
            cache: 0, fx: null,
            hud: [
                ['엣지 캐시', '받는 중', 'warn'],
                ['오리진 요청', '1 회', 'warn'],
                ['응답 위치', '오리진', '']
            ],
            deltas: [
                ['+', 'TTL 86400 초(하루)를 받음']
            ]
        },
        {
            key: 'edge_cache', name: '캐싱', kind: '원리', goal: 1,
            title: '엣지가 사본을 캐시 칸에 저장합니다',
            body: '엣지가 받은 콘텐츠를 캐시 칸에 넣습니다. TTL 이 지날 때까지 같은 요청은 이 사본으로 답합니다.',
            now: ['SLOT'], flow: [], cache: 1, fx: 'store',
            hud: [
                ['엣지 캐시', 'image.png', 'good'],
                ['오리진 요청', '1 회', 'warn'],
                ['응답 위치', '엣지', '']
            ],
            deltas: [
                ['+', '캐시 칸: 비어 있음 → image.png']
            ]
        },
        {
            key: 'edge_to_user', name: '첫 응답', kind: '원리', goal: 1,
            title: '첫 사용자에게 응답합니다',
            body: '엣지가 콘텐츠를 사용자에게 보냅니다. 첫 요청이라 헤더는 <code>X-Cache: MISS</code> 입니다. '
                + '이 한 번의 느린 응답이 다음 사용자들의 속도를 만듭니다.',
            now: ['USER'],
            flow: [['EDGE', 'USER', '200 OK (X-Cache: MISS)', 'accent', 0, 0.8]],
            cache: 1, fx: null,
            hud: [
                ['엣지 캐시', 'image.png', 'good'],
                ['오리진 요청', '1 회', 'warn'],
                ['응답 위치', '엣지', '']
            ],
            deltas: [
                ['~', '첫 요청은 MISS 로 끝남']
            ]
        },
        {
            key: 'hit', name: '캐시 히트', kind: '원리', goal: 2,
            title: '다음 요청은 엣지에서 끝납니다 (HIT)',
            body: '같은 파일을 요청하면 엣지가 캐시 칸의 사본으로 바로 답합니다. 오리진 요청은 늘지 않고 '
                + '헤더는 <code>X-Cache: HIT</code> 가 됩니다. 히트율이 높을수록 CDN 효율이 좋습니다.',
            now: ['USER', 'EDGE'],
            flow: [
                ['USER', 'EDGE', 'GET /image.png', 'accent', 0, 0.4],
                ['EDGE', 'USER', '200 OK (X-Cache: HIT)', 'ok', 0.5, 0.9]
            ],
            cache: 1, fx: 'hit',
            hud: [
                ['엣지 캐시', 'image.png', 'good'],
                ['오리진 요청', '1 회 (그대로)', 'good'],
                ['응답 위치', '엣지', 'good']
            ],
            deltas: [
                ['+', '오리진 왕복 없이 응답'],
                ['-', '오리진 부하: 요청이 늘어도 그대로']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '콘텐츠가 바뀌면 TTL 을 기다리거나 퍼지(purge), 해시 파일명으로 사본을 바꿔야 합니다.'
            }
        }
    ];

    /**
     * 이 단계에서 블록이 어떤 상태인지. 이번 단계에 밝히면 now, 직전 단계에 밝았으면 done.
     *
     * @param id 블록 이름 (USER · EDGE · ORIGIN · SLOT)
     * @param step 지금 단계
     * @param prev 이전 단계 (없으면 null)
     * @returns now · done · idle
     */
    function stateOf(id, step, prev) {
        if (step.now.indexOf(id) >= 0) return 'now';
        return prev && prev.now.indexOf(id) >= 0 ? 'done' : 'idle';
    }

    /**
     * 블록이 떠오른 높이. 새로 밝아지면 튕기며 오르고, 어두워지면 내려온다.
     *
     * @param id 블록 이름
     * @param step 지금 단계
     * @param prev 이전 단계 (없으면 null)
     * @param t 0~1 진행도
     * @param k 그리기 도구
     * @returns 떠오른 높이
     */
    function riseOf(id, step, prev, t, k) {
        var on = step.now.indexOf(id) >= 0;
        var was = !!prev && prev.now.indexOf(id) >= 0;
        if (on) return was ? 8 : 8 * k.back(k.seg(t, 0.15, 0.85));
        return was ? 8 * (1 - k.ez(k.seg(t, 0, 0.5))) : 0;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'CDN',
        pad: 16,
        aspect: 1.7,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '사용자 요청 · 응답' },
            { tone: 'ok', text: '엣지 서버와 캐시' },
            { tone: 'warn', text: '오리진 서버' }
        ],

        /**
         * 사용자 · 엣지 · 오리진을 한 줄로 놓고 요청과 응답 고리를 보낸다.
         * 엣지 아래 캐시 칸이 미스 때 비어 있다가 저장 단계에서 채워지고, 히트 단계에서 효과를 낸다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var ly = NODES.USER.cy;
            [0, 1].forEach(function (i) {
                var a = NODES[ORDER[i]], b = NODES[ORDER[i + 1]];
                k.line(svg, {
                    x1: a.cx + HW + 6, y1: ly, x2: b.cx - HW - 6, y2: ly,
                    tone: 'calm', w: 1.4, dash: '5 5', op: 0.34
                });
            });
            k.line(svg, {
                x1: SLOT.cx, y1: NODES.EDGE.cy + HH + 36, x2: SLOT.cx, y2: SLOT.cy - SLOT.hh - 2,
                tone: 'calm', w: 1.4, dash: '4 4', op: 0.34
            });

            var notes = [];
            ORDER.forEach(function (id) {
                var n = NODES[id];
                var state = stateOf(id, step, prev);
                var rise = riseOf(id, step, prev, t, k);
                k.cell(svg, {
                    x: n.cx - HW, y: n.cy - rise - HH, w: HW * 2, h: HH * 2, r: 10, tone: n.tone,
                    state: state
                });
                var lit = state !== 'idle';
                k.icon(svg, {
                    x: n.cx, y: n.cy - rise - 17, kind: n.icon, size: 13, op: lit ? 0.85 : 0.3
                });
                var nameText = k.text(svg, {
                    x: n.cx, y: n.cy - rise + 16, text: n.name, size: 10, bold: true, dim: !lit
                });
                if (state === 'now') k.mark(nameText, 'label');
                notes.push({ x: n.cx, y: n.cy + HH + 22, text: n.note, dim: !lit });
            });

            var slotState = stateOf('SLOT', step, prev);
            var fill = k.lerp(prev ? prev.cache : step.cache, step.cache, k.ez(k.seg(t, 0.3, 0.9)));
            k.cell(svg, {
                x: SLOT.cx - SLOT.hw, y: SLOT.cy - SLOT.hh, w: SLOT.hw * 2, h: SLOT.hh * 2, r: 8,
                tone: fill > 0.5 ? 'ok' : 'calm', state: slotState
            });
            k.text(svg, {
                x: SLOT.cx, y: SLOT.cy + 1, text: '비어 있음', size: 9.5, op: 0.42 * (1 - fill)
            });
            var slotText = k.text(svg, {
                x: SLOT.cx, y: SLOT.cy + 1, text: 'image.png', size: 9.5, bold: true, op: fill
            });
            if (slotState === 'now') k.mark(slotText, 'label');
            notes.push({
                x: SLOT.cx, y: SLOT.cy + SLOT.hh + 22, text: '엣지 캐시 칸', dim: slotState === 'idle'
            });

            if (step.fx === 'miss') {
                k.fx(svg, {
                    cx: SLOT.cx + SLOT.hw - 14, cy: SLOT.cy - SLOT.hh + 4, r: 20, kind: 'burst',
                    tone: 'bad'
                });
                k.fxCross(svg, { cx: SLOT.cx + SLOT.hw - 14, cy: SLOT.cy - SLOT.hh + 4, r: 8 });
            } else if (step.fx) {
                k.fx(svg, { cx: SLOT.cx, cy: SLOT.cy, r: 40, kind: 'pop', tone: 'ok' });
            }

            var live = -1;
            step.flow.forEach(function (f, i) {
                if (t >= f[4]) live = i;
            });
            step.flow.forEach(function (f, i) {
                if (t < f[4]) return;
                var a = NODES[f[0]], b = NODES[f[1]];
                var dir = b.cx > a.cx ? 1 : -1;
                var x1 = a.cx + dir * (HW + 6), x2 = b.cx - dir * (HW + 6);
                k.link(svg, {
                    x1: x1, y1: ly, x2: x2, y2: ly, tone: f[3], w: i === live ? 2.8 : 2,
                    op: i === live ? 0.92 : 0.3, head: 9, arrow: i === live ? 'end' : 'none'
                });
                if (i !== live) return;
                var px = k.lerp(x1, x2, k.ez(k.seg(t, f[4], f[5])));
                k.circle(svg, { cx: px, cy: ly, r: 10, tone: f[3], w: 2 });
                k.circle(svg, { cx: px - 3, cy: ly - 3, r: 2.6, fill: 'var(--lift)', op: 0.55 });
                notes.push({
                    x: (a.cx + b.cx) / 2, y: b.cy - HH - 26, text: f[2], tone: f[3], bold: true,
                    size: 10
                });
            });

            notes.forEach(function (nt) {
                k.text(svg, {
                    x: nt.x, y: nt.y, text: nt.text, size: nt.size || 9.5, bold: nt.bold,
                    tone: nt.tone, dim: nt.dim, plate: true
                });
            });
        }
    });
})();