/**
 * 캐시 메모리 — 2.5D 시각화
 *
 * CPU 아래에 캐시 슬롯 네 칸을 한 줄로 두고, 그 아래에 메인 메모리 블록 여덟 개를 깐다.
 * 요청 하나가 슬롯에서 끝나면 히트, 메인 메모리까지 다녀오면 미스다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var PLANE = window.CsFlow.viz25.project.plane;
    var BLOCKS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

    var GOALS = [
        '히트와 미스가 갈리는 자리',
        '방금 쓴 블록을 다시 쓸 때 캐시가 버는 시간',
        '슬롯이 꽉 찼을 때 무엇을 내보내는지',
        '내보낸 블록을 다시 찾으면 또 미스가 되는 이유'
    ];

    var STEPS = [
        {
            key: 'miss1', name: '미스 A', kind: '원리', goal: 0,
            title: '처음 찾는 블록',
            body: 'CPU 가 블록 A 를 찾습니다. 캐시가 비어 있으니 미스입니다. 메인 메모리에서 A 를 가져와 '
                + '슬롯 0 에 올립니다. 처음 접근하는 블록은 캐시가 아무리 커도 미스가 되는 강제 미스입니다.',
            req: 'A', slots: ['A', null, null, null], place: 0, mem: 0,
            hud: [
                ['요청', 'A', ''],
                ['히트 / 미스', '0 / 1', 'warn'],
                ['히트율', '0 %', 'bad']
            ],
            value: 0
        },
        {
            key: 'miss2', name: '미스 B', kind: '원리', goal: 0,
            title: '두 번째도 미스',
            body: '블록 B 도 캐시에 없어 메인 메모리에서 가져와 슬롯 1 에 올립니다. 캐시가 한 번에 가져오는 단위는 '
                + '바이트가 아니라 블록(캐시 라인, 보통 64바이트)입니다.',
            req: 'B', slots: ['A', 'B', null, null], place: 1, mem: 1,
            hud: [
                ['요청', 'B', ''],
                ['히트 / 미스', '0 / 2', 'warn'],
                ['히트율', '0 %', 'bad']
            ],
            deltas: [
                ['+', '채운 슬롯: 1 → 2 개']
            ],
            value: 0
        },
        {
            key: 'hit1', name: '히트 A', kind: '원리', goal: 1,
            title: '방금 쓴 블록을 다시',
            body: 'A 를 다시 찾습니다. 슬롯 0 에 그대로 있으니 히트입니다. 메인 메모리까지 가지 않고 캐시에서 바로 '
                + '돌려줍니다. 방금 쓴 데이터를 곧 다시 쓰는 성질을 시간 지역성이라 합니다.',
            req: 'A', hit: true, slots: ['A', 'B', null, null], at: 0,
            hud: [
                ['요청', 'A', ''],
                ['히트 / 미스', '1 / 2', 'good'],
                ['히트율', '33 %', 'warn']
            ],
            deltas: [
                ['~', '히트율: 0 → 33 %'],
                ['+', '메인 메모리 왕복 한 번을 덜었습니다']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '히트면 메인 메모리 왕복이 사라집니다. 캐시가 버는 시간은 전부 여기서 나옵니다.'
            },
            value: 33
        },
        {
            key: 'miss3', name: '미스 C', kind: '원리', goal: 1,
            title: '빈 슬롯이 아직 있습니다',
            body: '블록 C 는 캐시에 없지만 슬롯 2 가 비어 있어 그대로 올립니다. 빈 자리가 남아 있는 동안에는 '
                + '아무것도 내보내지 않습니다.',
            req: 'C', slots: ['A', 'B', 'C', null], place: 2, mem: 2,
            hud: [
                ['요청', 'C', ''],
                ['히트 / 미스', '1 / 3', 'warn'],
                ['히트율', '25 %', 'warn']
            ],
            value: 25
        },
        {
            key: 'full', name: '꽉 찬 캐시', kind: '트레이드오프', goal: 2,
            title: '네 칸이 다 찼습니다',
            body: '블록 D 까지 올라가 슬롯 네 개가 모두 찼습니다. 다음 미스부터는 들어갈 자리를 만들려고 무언가를 '
                + '내보내야 합니다. 지금 가장 오래 쓰지 않은 것은 B 입니다.',
            req: 'D', slots: ['A', 'B', 'C', 'D'], place: 3, mem: 3, lru: 1,
            hud: [
                ['요청', 'D', ''],
                ['히트 / 미스', '1 / 4', 'warn'],
                ['히트율', '20 %', 'bad']
            ],
            deltas: [
                ['+', '채운 슬롯: 3 → 4 개'],
                ['-', '이제부터 미스는 교체를 부릅니다']
            ],
            value: 20
        },
        {
            key: 'hit2', name: '히트 B', kind: '원리', goal: 2,
            title: '히트가 순서를 바꿉니다',
            body: 'B 를 다시 찾아 히트입니다. 방금 썼으니 B 가 가장 최근 블록이 되고, 가장 오래 쓰지 않은 블록은 '
                + 'A 로 바뀝니다. 교체 정책은 이 순서만 보고 내보낼 것을 고릅니다.',
            req: 'B', hit: true, slots: ['A', 'B', 'C', 'D'], at: 1, lru: 0,
            hud: [
                ['요청', 'B', ''],
                ['히트 / 미스', '2 / 4', 'good'],
                ['히트율', '33 %', 'warn']
            ],
            deltas: [
                ['~', '가장 오래 안 쓴 블록: B → A'],
                ['~', '히트율: 20 → 33 %']
            ],
            value: 33
        },
        {
            key: 'evict', name: 'LRU 교체', kind: '함정', goal: 3,
            title: '한 칸을 비워야 들어갑니다',
            body: '블록 E 는 캐시에 없고 빈 슬롯도 없습니다. LRU 정책은 가장 오래 쓰지 않은 A 를 내보내고 그 자리에 '
                + 'E 를 올립니다. 내보낸 A 를 다시 찾으면 그때는 또 미스입니다. 이제 가장 오래 쓰지 않은 블록은 C 입니다.',
            req: 'E', slots: ['E', 'B', 'C', 'D'], place: 0, mem: 4, evict: 'A', lru: 2,
            hud: [
                ['요청', 'E', ''],
                ['히트 / 미스', '2 / 5', 'warn'],
                ['히트율', '29 %', 'bad']
            ],
            deltas: [
                ['-', '슬롯 0: A → E'],
                ['-', 'A 를 다시 찾으면 미스']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '쫓겨났다가 다시 필요해지는 미스를 용량 미스라 합니다. 캐시를 키우면 줄지만 '
                    + '큰 캐시는 찾는 시간도 길어져서 한없이 키울 수는 없습니다.'
            },
            value: 29
        }
    ];

    var CPU = (function () {
        var p = PLANE(-176, -200);
        return { cx: p.x, cy: p.y, hw: 50, hh: 28, body: 30 };
    })();

    /**
     * 캐시 슬롯 i. 가로 간격 98 는 두 블록 폭의 합보다 커서 글자가 겹치지 않는다.
     *
     * @param i 슬롯 번호
     * @returns 블록 자리 { cx, cy, hw, hh, body }
     */
    function slot(i) {
        var p = PLANE(-147 + i * 98, -64);
        return { cx: p.x, cy: p.y, hw: 46, hh: 28, body: 26 };
    }

    /**
     * 메인 메모리 블록 j. 여덟 개라 슬롯보다 작게 둔다.
     *
     * @param j 메모리 블록 번호
     * @returns 블록 자리 { cx, cy, hw, hh, body }
     */
    function cellOf(j) {
        var p = PLANE(-182 + j * 52, 150);
        return { cx: p.x, cy: p.y, hw: 25, hh: 19, body: 14 };
    }

    /**
     * 요청이 떠다니는 높이. 블록 안의 글자를 가리지 않게 윗면 위에 띄운다.
     *
     * @param g 블록 자리
     * @param up 윗면에서 띄울 높이. 기본 16
     * @returns 점 { x, y }
     */
    function hover(g, up) {
        return { x: g.cx, y: g.cy - g.hh - (up === undefined ? 16 : up) };
    }

    /**
     * 구간 표 위에서 t 때의 자리.
     *
     * @param k 그리기 도구 묶음(kit)
     * @param t 0~1 진행도
     * @param pts [[구간 끝 시각, x, y], …]
     * @returns 그 시각의 점 { x, y }
     */
    function trace(k, t, pts) {
        for (var i = 0; i < pts.length - 1; i++) {
            var a = pts[i], b = pts[i + 1];
            if (t <= b[0]) {
                var u = k.ez(k.seg(t, a[0], b[0]));
                return { x: k.lerp(a[1], b[1], u), y: k.lerp(a[2], b[2], u) };
            }
        }
        var z = pts[pts.length - 1];
        return { x: z[1], y: z[2] };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '캐시 메모리',
        pad: 16,
        aspect: 1.3,
        minW: 520,
        goals: GOALS,
        steps: STEPS,
        countIndex: 2,
        countUnit: '%',
        legend: [
            { tone: 'ok', text: '히트' },
            { tone: 'bad', text: '미스 · 교체' },
            { tone: 'accent', text: '캐시 슬롯' },
            { tone: 'warn', text: '메인 메모리' }
        ],

        /**
         * CPU, 캐시 슬롯 넷, 메인 메모리 블록 여덟을 그리고 요청 하나의 길을 따라간다.
         * 히트는 슬롯에서 끝나 초록 효과를, 미스는 메모리까지 다녀와 X 효과를 낸다. LRU 교체 슬롯도 표시한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var target = step.hit ? step.at : step.place;
            var tg = slot(target);
            var mem = step.hit ? null : cellOf(step.mem);
            var start = { x: CPU.cx, y: CPU.cy };
            var land = hover(tg);
            var pts = step.hit
                ? [[0, start.x, start.y], [0.55, land.x, land.y]]
                : [
                    [0, start.x, start.y],
                    [0.3, land.x, land.y],
                    [0.62, hover(mem, 14).x, hover(mem, 14).y],
                    [0.95, land.x, land.y]
                ];

            k.link(svg, {
                x1: CPU.cx, y1: CPU.cy + CPU.hh + CPU.body, x2: land.x, y2: land.y - 12,
                tone: 'accent', w: 2.2, op: 0.7, head: 9
            });
            if (mem) {
                k.link(svg, {
                    x1: tg.cx, y1: tg.cy + tg.hh + tg.body + (step.lru === target ? 94 : 48),
                    x2: mem.cx, y2: mem.cy - mem.hh - 4,
                    tone: 'warn', w: 2.2, op: 0.75, head: 9, arrow: 'both', dash: '7 6'
                });
            }

            k.box(svg, {
                cx: CPU.cx, cy: CPU.cy, hw: CPU.hw, hh: CPU.hh, body: CPU.body,
                tone: 'accent', state: 'now'
            });
            k.icon(svg, { x: CPU.cx, y: CPU.cy - k.u(16), kind: 'chip', size: 13, op: 0.85 });
            k.text(svg, { x: CPU.cx, y: CPU.cy + k.u(13), text: 'CPU', size: 11, bold: true });
            k.text(svg, {
                x: CPU.cx, y: CPU.cy - CPU.hh - 24,
                text: '요청: 블록 ' + step.req, size: 10, bold: true, tone: 'accent'
            });

            for (var si = 0; si < 4; si++) {
                var g = slot(si);
                var held = step.slots[si];
                var isHit = step.hit && si === step.at;
                var isNew = !step.hit && si === step.place;
                var tone = isHit ? 'ok' : (step.evict && isNew ? 'bad' : 'accent');
                var rise = (isHit || isNew) ? 8 * k.back(k.seg(t, 0.2, 0.9)) : 0;
                k.box(svg, {
                    cx: g.cx, cy: g.cy, hw: g.hw, hh: g.hh, body: g.body,
                    tone: tone, state: held ? (isHit || isNew ? 'now' : 'done') : 'idle', rise: rise
                });
                if (step.evict && isNew) {
                    k.text(svg, {
                        x: g.cx, y: g.cy - rise + 1, text: step.evict, size: 13, bold: true,
                        tone: 'bad', op: 1 - k.ez(k.seg(t, 0.3, 0.6))
                    });
                    k.text(svg, {
                        x: g.cx, y: g.cy - rise + 1, text: held, size: 13, bold: true,
                        op: k.ez(k.seg(t, 0.55, 0.9))
                    });
                } else if (held) {
                    k.text(svg, {
                        x: g.cx, y: g.cy - rise + 1, text: held, size: 13, bold: true,
                        op: isNew ? k.ez(k.seg(t, 0.6, 0.95)) : 1
                    });
                } else {
                    k.text(svg, { x: g.cx, y: g.cy + 1, text: '—', size: 12, dim: true });
                }
                k.text(svg, {
                    x: g.cx, y: g.cy + g.hh + g.body + 30,
                    text: '슬롯 ' + si, size: 8.5, dim: !held, plate: true
                });
                if (step.lru === si) {
                    k.text(svg, {
                        x: g.cx, y: g.cy + g.hh + g.body + 30 + 42,
                        text: '가장 오래 안 씀', size: 8.5, bold: true, tone: 'warn', plate: true
                    });
                }
            }

            BLOCKS.forEach(function (b, j) {
                var c = cellOf(j);
                var fetch = mem && step.mem === j;
                k.box(svg, {
                    cx: c.cx, cy: c.cy, hw: c.hw, hh: c.hh, body: c.body,
                    tone: 'warn', state: fetch ? 'now' : 'idle',
                    rise: fetch ? 7 * k.back(k.seg(t, 0.35, 0.95)) : 0
                });
                k.text(svg, {
                    x: c.cx, y: c.cy + (fetch ? -7 * k.back(k.seg(t, 0.35, 0.95)) : 0),
                    text: b, size: 10.5, bold: true, dim: !fetch
                });
            });
            k.text(svg, {
                x: 0, y: 150 + 19 + 14 + 34, text: '메인 메모리 — 블록 여덟 개', size: 9, dim: true
            });

            var trail = k.el('g');
            for (var s = 0; s < 6; s++) {
                var q = trace(k, t * (s / 6), pts);
                k.circle(trail, {
                    cx: q.x, cy: q.y, r: 3 + s * 0.8, fill: 'var(--s-accent)', op: 0.05 + s * 0.02
                });
            }
            svg.appendChild(trail);

            if (step.hit) {
                if (t >= 0.5) {
                    k.fx(svg, { cx: land.x, cy: land.y, r: 13, kind: 'pop', tone: 'ok' });
                    k.fx(svg, { cx: land.x, cy: land.y, r: 21, kind: 'spot', tone: 'ok' });
                }
            } else if (t >= 0.28 && t < 0.62) {
                k.fx(svg, { cx: land.x, cy: land.y, r: 12, kind: 'burst', tone: 'bad' });
                k.fxCross(svg, { cx: land.x, cy: land.y, r: 6 });
            } else if (t >= 0.9) {
                k.fx(svg, { cx: land.x, cy: land.y, r: 13, kind: 'moved', tone: 'ok' });
            }

            var p = trace(k, t, pts);
            var dot = k.el('g');
            dot.appendChild(k.el('circle', {
                cx: p.x, cy: p.y, r: 14, fill: 'var(--s-accent)', opacity: 0.16,
                filter: 'url(#' + k.uid + '-tight)'
            }));
            k.circle(dot, { cx: p.x, cy: p.y, r: 8, tone: 'accent', w: 2 });
            k.text(dot, { x: p.x, y: p.y, text: step.req, size: 9, bold: true });
            svg.appendChild(dot);
        }
    });
})();