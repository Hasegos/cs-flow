/**
 * 메모리 계층 구조 — 2.5D 시각화
 *
 * 등각 판 여섯 장을 위에서 아래로 쌓고, 찾는 데이터가 층을 하나씩 내려간다.
 * 층 이름과 속도 · 크기는 판 오른쪽 열에 적는다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var COL_X = -200, ROW_GAP = 92, INFO_X = -110;

    var LAYERS = [
        {
            name: '레지스터', time: '< 1 ns', size: '수백 B', tone: 'accent', icon: 'bolt'
        },
        {
            name: 'L1 캐시', time: '1~4 ns', size: '32~128 KB', tone: 'accent', icon: 'bolt'
        },
        {
            name: 'L2 캐시', time: '4~12 ns', size: '256KB~4MB', tone: 'calm', icon: 'chip'
        },
        {
            name: 'L3 캐시', time: '20~40 ns', size: '4~64 MB', tone: 'calm', icon: 'chip'
        },
        {
            name: '메인 메모리', time: '60~100 ns', size: '4~128 GB', tone: 'warn', icon: 'stack'
        },
        { name: '보조 기억 장치',  time: '50 µs~10 ms', size: '수백 GB~TB', tone: 'warn',   icon: 'disk'  }
    ];

    var GOALS = [
        '층마다 속도와 크기가 어떻게 달라지는지',
        '왜 빠른 저장 장치는 작게 만들 수밖에 없는지',
        'CPU 안과 밖 사이에 있는 속도 절벽',
        '캐시가 성능을 좌우하는 이유'
    ];

    var STEPS = [
        {
            key: 'intro', name: '계층', kind: '원리', goal: 0,
            title: '저장 장치는 한 종류가 아닙니다',
            body: 'CPU 와 디스크 사이에는 여러 층이 있습니다. 위로 갈수록 빠르고 작으며, 아래로 갈수록 느리고 큽니다. '
                + '빠른 저장 장치일수록 비싸기 때문에 조금밖에 담지 못합니다.',
            at: -1,
            hud: [
                ['찾는 중', '시작 전', ''],
                ['여기까지 걸린 시간', '0 ns', ''],
                ['거쳐 온 단계', '0 / 6', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '속도와 크기는 맞바꾸는 관계입니다. 둘 다 가질 수는 없습니다.'
            },
            value: 0
        },
        {
            key: 'register', name: '레지스터', kind: '원리', goal: 0,
            title: 'CPU 가 가장 먼저 보는 곳',
            body: '레지스터는 CPU 안에 있는 몇 개의 칸입니다. 1 ns 도 안 걸리지만 전부 합쳐도 수백 바이트라, '
                + '지금 당장 계산에 쓰는 값만 담을 수 있습니다.',
            at: 0, miss: true,
            hud: [
                ['찾는 중', '레지스터', 'good'],
                ['여기까지 걸린 시간', '1 ns', 'good'],
                ['거쳐 온 단계', '1 / 6', '']
            ],
            deltas: [
                ['~', '찾는 곳: 시작 전 → 레지스터'],
                ['~', '걸린 시간: 0 → 1 ns']
            ],
            value: 1
        },
        {
            key: 'l1', name: 'L1', kind: '원리', goal: 1,
            title: '한 칸 내려갑니다',
            body: '레지스터에 없으면 L1 캐시를 봅니다. 아직 CPU 안쪽이라 4 ns 면 닿습니다. '
                + '크기는 32~128 KB 로, 레지스터보다 수백 배 큽니다.',
            at: 1, miss: true,
            hud: [
                ['찾는 중', 'L1 캐시', 'good'],
                ['여기까지 걸린 시간', '5 ns', 'good'],
                ['거쳐 온 단계', '2 / 6', '']
            ],
            deltas: [
                ['~', '찾는 곳: 레지스터 → L1 캐시'],
                ['~', '걸린 시간: 1 → 5 ns'],
                ['+', '찾을 수 있는 범위: 수백 B → 128 KB']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '한 층 내려갈 때마다 크기는 수백 배 늘고 속도는 몇 배 느려집니다.'
            },
            value: 5
        },
        {
            key: 'l3', name: 'L3', kind: '원리', goal: 1,
            title: '코어들이 함께 쓰는 마지막 캐시',
            body: 'L2 에서도 찾지 못했습니다. L3 는 여러 코어가 공유하는 마지막 캐시입니다. '
                + '여기서도 없으면 CPU 밖으로 나가야 합니다.',
            at: 3, miss: true,
            hud: [
                ['찾는 중', 'L3 캐시', 'warn'],
                ['여기까지 걸린 시간', '45 ns', 'warn'],
                ['거쳐 온 단계', '4 / 6', '']
            ],
            deltas: [
                ['~', '찾는 곳: L1 → L3 캐시'],
                ['~', '걸린 시간: 5 → 45 ns'],
                ['-', '여기도 빗나가면 CPU 밖']
            ],
            value: 45
        },
        {
            key: 'ram', name: 'RAM', kind: '트레이드오프', goal: 2,
            title: 'CPU 밖의 속도 절벽',
            body: 'CPU 밖으로 나왔습니다. 메인 메모리는 60~100 ns — 레지스터보다 <code>100 배</code> 느립니다. '
                + '여기서부터는 신호가 CPU 밖으로 나갑니다. 격차 자체는 다음 칸인 디스크에서 훨씬 더 벌어집니다.',
            at: 4, miss: true, cliff: true,
            hud: [
                ['찾는 중', '메인 메모리', 'bad'],
                ['여기까지 걸린 시간', '145 ns', 'bad'],
                ['거쳐 온 단계', '5 / 6', '']
            ],
            deltas: [
                ['~', '찾는 곳: L3 캐시 → 메인 메모리'],
                ['~', '걸린 시간: 45 → 145 ns'],
                ['-', 'CPU 안 → 밖. 신호가 보드를 건너갑니다']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '캐시 적중률이 1% 떨어지면 평균 응답 시간이 눈에 띄게 늘어나는 이유가 이 절벽 때문입니다.'
            },
            value: 145
        },
        {
            key: 'disk', name: '보조기억', kind: '정리', goal: 3,
            title: '메모리에도 없다면',
            body: '마지막은 디스크입니다. 50 µs~10 ms — 레지스터의 <code>1,000 만 배</code>입니다. '
                + '그래서 자주 쓰는 데이터를 위층에 올려 두는 일, 곧 캐싱이 성능의 거의 전부를 결정합니다.',
            at: 5, hit: true,
            hud: [
                ['찾는 중', 'SSD / HDD', 'bad'],
                ['여기까지 걸린 시간', '10 ms', 'bad'],
                ['거쳐 온 단계', '6 / 6', '']
            ],
            deltas: [
                ['~', '찾는 곳: 메인 메모리 → SSD / HDD'],
                ['-', '걸린 시간: 145 ns → 10 ms']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '계층은 느린 저장소를 빠르게 보이게 만드는 장치입니다. 캐시가 맞으면 아래층은 없는 셈이 됩니다.'
            },
            value: 1e7
        }
    ];

    STEPS.forEach(function (st) {
        if (st.at < 0 || st.at === LAYERS.length - 1) return;
        var g = layout(st.at);
        st.focus = [-330, Math.min(g.cy + g.body / 2 - 215, -150), 500, 430];
    });

    /**
     * 층 i 의 중심과 크기. 아래로 갈수록 넓어진다.
     *
     * @param i 층 번호
     * @returns 블록 자리 { cx, cy, hw, hh, body }
     */
    function layout(i) {
        var t = i / (LAYERS.length - 1);
        return { cx: COL_X, cy: -230 + i * ROW_GAP,
            hw: 40 + t * 30, hh: 20 + t * 4, body: 22 + t * 6 };
    }

    /**
     * 층 i 에서 길이 드나드는 자리.
     *
     * @param i 층 번호
     * @param dir -1 은 들어오는 쪽(판 윗꼭짓점), 1 은 나가는 쪽(판 아랫꼭짓점)
     * @returns 점 { x, y }
     */
    function port(i, dir) {
        var g = layout(i);
        return { x: g.cx, y: dir < 0 ? g.cy - g.hh : g.cy + g.hh + g.body };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '메모리 계층 구조',
        pad: 14,
        aspect: 1.15,
        goals: GOALS,
        steps: STEPS,
        countIndex: 1,
        countUnit: 'ns',
        legend: [
            { tone: 'accent', text: '빠르고 작음' },
            { tone: 'warn', text: '느리고 큼' },
            { tone: 'ok', text: '찾고 있는 데이터' }
        ],

        /**
         * 여섯 층 피라미드를 쌓고 찾는 데이터가 층을 내려가는 모습을 그린다.
         * 층마다 히트는 초록, 미스는 X 효과를 내고, 속도 절벽 단계는 CPU 안팎 경계를 표시한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var ax = k.el('g');
            k.line(ax, { x1: -310, y1: -190, x2: -310, y2: 190, w: 1, dash: '2 6', op: 0.4 });
            k.text(ax, { x: -310, y: -212, text: '빠름', size: 10.5, bold: true, tone: 'accent' });
            k.text(ax, { x: -310, y: 212, text: '느림', size: 10.5, bold: true, tone: 'warn' });
            svg.appendChild(ax);

            var from = prev ? prev.at : step.at;
            var cur = k.lerp(from, step.at, k.ez(t));

            for (var li = 0; li < LAYERS.length - 1; li++) {
                var a0 = port(li, 1), a1 = port(li + 1, -1);
                var past = step.at > li;
                k.link(svg, {
                    x1: a0.x, y1: a0.y, x2: a1.x, y2: a1.y, head: 9,
                    tone: past ? 'accent' : 'calm',
                    w: past ? 2.8 : 2, op: past ? 0.9 : 0.34,
                    dash: past ? null : '7 6'
                });
            }

            LAYERS.forEach(function (L, i) {
                var g = layout(i);
                var state = step.at < 0 ? 'idle'
                    : (i < step.at ? 'done' : (i === step.at ? 'now' : 'idle'));
                if (step.at >= 0 && i === step.at + 1) {
                    k.mark(k.circle(svg, {
                        cx: g.cx - g.hw - 14, cy: g.cy + g.body / 2, r: 4, tone: 'calm'
                    }), 'wait');
                }
                var wasNow = prev && prev.at === i;
                var rise = state === 'now' ? 9 * k.back(k.seg(t, 0.15, 0.85))
                    : (wasNow ? 9 * (1 - k.ez(k.seg(t, 0, 0.5))) : 0);
                k.box(svg, {
                    cx: g.cx, cy: g.cy, hw: g.hw, hh: g.hh, body: g.body,
                    tone: L.tone, state: state, rise: rise
                });
                var lit = state !== 'idle' || step.at < 0;
                var mid = g.cy + g.body / 2;
                k.icon(svg, {
                    x: g.cx, y: g.cy - rise, kind: L.icon, size: 13, op: lit ? 0.85 : 0.3
                });
                k.text(svg, {
                    x: INFO_X, y: mid - 14, anchor: 'start', text: L.name, size: 10.5, bold: true,
                    dim: !lit
                });
                k.text(svg, {
                    x: INFO_X, y: mid + 14, anchor: 'start', text: L.time + ' · ' + L.size, size: 9,
                    dim: !lit
                });
            });

            if (step.at < 0) return;

            /**
             * 층 사이를 흐르는 점의 자리. 정수 부분은 층 번호이고, 소수 부분의 앞 45% 는 그 층 안, 나머지는 다음 층으로 가는 길이다.
             *
             * @param v 층 번호 + 진행 비율
             * @returns 점 { x, y }
             */
            function pos(v) {
                var i0 = Math.max(0, Math.floor(v));
                if (i0 >= LAYERS.length - 1) return port(LAYERS.length - 1, -1);
                var f = v - i0;
                var a = port(i0, -1), b = port(i0, 1), c = port(i0 + 1, -1);
                if (f < 0.45) return {
                    x: k.lerp(a.x, b.x, f / 0.45), y: k.lerp(a.y, b.y, f / 0.45)
                };
                var q = (f - 0.45) / 0.55;
                return { x: k.lerp(b.x, c.x, q), y: k.lerp(b.y, c.y, q) };
            }

            var trail = k.el('g');
            for (var s = 0; s < 7; s++) {
                var p0 = pos(k.lerp(Math.max(0, from), cur, s / 7));
                k.circle(trail, {
                    cx: p0.x, cy: p0.y, r: 3 + s * 0.6, fill: 'var(--s-ok)', op: 0.05 + s * 0.022
                });
            }
            svg.appendChild(trail);

            var p = pos(cur);
            var dot = k.el('g');

            if (step.miss) {
                k.fx(svg, { cx: p.x, cy: p.y, r: 11, kind: 'burst', tone: 'bad' });
                k.fxCross(svg, { cx: p.x, cy: p.y, r: 5.5 });
            } else if (step.hit) {
                k.fx(svg, { cx: p.x, cy: p.y, r: 12, kind: 'pop', tone: 'ok' });
                k.fx(svg, { cx: p.x, cy: p.y, r: 20, kind: 'spot', tone: 'ok' });
            }

            if (step.cliff) {
                var mid = port(3, 1).y + 5;
                k.line(svg, {
                    x1: -300, y1: mid, x2: 330, y2: mid,
                    tone: 'bad', w: 2.2, dash: '8 6', op: k.ez(k.seg(t, 0.3, 0.9)) * 0.85
                });
                k.text(svg, {
                    x: INFO_X, y: mid, anchor: 'start', text: 'CPU 안 → 밖', size: 9.5, bold: true,
                    tone: 'bad',
                    plate: true, op: k.ez(k.seg(t, 0.4, 1))
                });
            }
            dot.appendChild(k.el('circle', {
                cx: p.x, cy: p.y, r: 14, fill: 'var(--s-ok)', opacity: 0.14,
                filter: 'url(#' + k.uid + '-tight)'
            }));
            k.circle(dot, { cx: p.x, cy: p.y, r: 7.5, tone: 'ok', w: 2 });
            k.circle(dot, { cx: p.x - 2, cy: p.y - 2.4, r: 2, fill: 'var(--lift)', op: 0.55 });
            svg.appendChild(dot);
        }
    });
})();