/**
 * 가상 메모리 — 2.5D 시각화
 *
 * 윗줄에 CPU · TLB · 물리 메모리를, 아랫줄에 페이지 테이블 · 디스크를 둔다.
 * 요청 하나가 어디까지 내려가야 답을 찾는지가 TLB 히트 · TLB 미스 · 페이지 폴트를 가른다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var PLANE = window.CsFlow.viz25.project.plane;

    var NODES = {
        cpu: {
            x: -235, y: -120, minHw: 46, hh: 22, body: 30, name: 'CPU', tone: 'accent',
            icon: 'chip', sub: null
        },
        tlb: {
            x: -70, y: -120, minHw: 46, hh: 22, body: 30, name: 'TLB', tone: 'accent', icon: 'bolt',
            sub: '변환 캐시'
        },
        ram: {
            x: 125, y: -120, minHw: 50, hh: 23, body: 31, name: '물리 메모리', tone: 'ok', icon: 'stack',
            sub: '프레임'
        },
        pt: {
            x: -5, y: 44, minHw: 54, hh: 24, body: 32, name: '페이지 테이블', tone: 'calm', icon: 'file',
            sub: 'VPN → PFN'
        },
        disk: {
            x: 215, y: 44, minHw: 44, hh: 21, body: 29, name: '디스크', tone: 'warn', icon: 'disk',
            sub: '스왑 영역'
        }
    };

    var ORDER = ['cpu', 'tlb', 'ram', 'pt', 'disk'];

    var GOALS = [
        '가상 주소가 VPN 과 Offset 으로 나뉘는 것',
        'TLB 를 먼저 보는 이유',
        'TLB 미스와 페이지 폴트가 다른 것',
        '폴트 한 번에 드는 비용'
    ];

    var STEPS = [
        {
            key: 'split', name: '주소 쪼개기', kind: '원리', goal: 0,
            title: '가상 주소를 둘로 나눕니다',
            body: 'CPU 는 물리 주소가 아니라 가상 주소로 요청합니다. 하드웨어는 이 주소를 페이지 번호(VPN)와 '
                + '페이지 안의 위치(Offset)로 나눠, VPN 만 물리 프레임 번호(PFN)로 바꾸고 Offset 은 그대로 붙입니다. '
                + '페이지 크기는 보통 <code>4KB</code>입니다.',
            path: ['cpu'], vpn: 'VPN 1',
            hud: [
                ['가상 주소', '0x1000', ''],
                ['쪼개기', 'VPN 1 + Offset', ''],
                ['물리 주소', '변환 전', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '바꿀 것은 페이지 번호뿐입니다. 그래서 변환 표는 주소마다가 아니라 페이지마다 한 줄입니다.'
            }
        },
        {
            key: 'tlbhit', name: 'TLB 히트', kind: '원리', goal: 1,
            title: 'TLB 에 답이 있으면',
            body: '가상 주소 <code>0x1000</code> 을 요청합니다. TLB 에 VPN 1 → PFN 5 가 들어 있어 히트입니다. '
                + '페이지 테이블을 보지 않고 물리 주소 <code>0x5000</code> 으로 바꿔 바로 물리 메모리에 접근합니다.',
            path: ['cpu', 'tlb', 'ram'], vpn: 'VPN 1',
            hud: [
                ['가상 주소', '0x1000', ''],
                ['변환', 'VPN 1 → PFN 5', 'good'],
                ['물리 주소', '0x5000', 'good']
            ],
            deltas: [
                ['~', '들른 곳: CPU → TLB → 물리 메모리']
            ]
        },
        {
            key: 'tlbmiss', name: 'TLB 미스', kind: '원리', goal: 2,
            title: 'TLB 에 없으면 표를 봅니다',
            body: '<code>0x2000</code> 은 TLB 에 없습니다(미스). 페이지 테이블에서 VPN 2 → PFN 8 을 찾아 TLB 에 '
                + '채워 넣고 물리 메모리에 접근합니다. 데이터는 이미 메모리에 있으니 디스크는 건드리지 않습니다.',
            path: ['cpu', 'tlb', 'pt', 'tlb', 'ram'], vpn: 'VPN 2', fail: 'tlb', failT: 0.25,
            hud: [
                ['가상 주소', '0x2000', ''],
                ['변환', 'VPN 2 → PFN 8', 'warn'],
                ['물리 주소', '0x8000', 'warn']
            ],
            deltas: [
                ['~', '들른 곳: TLB → 페이지 테이블 → 물리 메모리'],
                ['+', 'TLB 에 VPN 2 → PFN 8 등록']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: 'TLB 미스는 표를 한 번 더 걸어 내려가는 비용(구조에 따라 대략 10~100 사이클)입니다. '
                    + '페이지 폴트와는 다릅니다.'
            }
        },
        {
            key: 'tlbhit2', name: '다시 히트', kind: '원리', goal: 2,
            title: '같은 페이지를 다시',
            body: '같은 <code>0x2000</code> 을 다시 요청합니다. 방금 TLB 에 채워 둔 변환이 있으니 이번에는 '
                + '페이지 테이블을 보지 않습니다. 지역성 덕분에 TLB 히트율은 대체로 아주 높습니다.',
            path: ['cpu', 'tlb', 'ram'], vpn: 'VPN 2',
            hud: [
                ['가상 주소', '0x2000', ''],
                ['변환', 'VPN 2 → PFN 8', 'good'],
                ['물리 주소', '0x8000', 'good']
            ],
            deltas: [
                ['~', '페이지 테이블 조회: 1회 → 0회'],
                ['+', '같은 주소를 두 번째부터는 TLB 에서 끝냅니다']
            ]
        },
        {
            key: 'fault', name: '페이지 폴트', kind: '함정', goal: 3,
            title: '메모리에 페이지가 없을 때',
            body: '<code>0x3000</code> 은 TLB 에도 페이지 테이블에도 쓸 수 있는 매핑이 없습니다. CPU 가 예외를 올리고, '
                + '운영체제가 디스크에서 페이지를 읽어 빈 프레임에 올린 뒤 페이지 테이블과 TLB 를 갱신하고 '
                + '폴트가 났던 명령어를 처음부터 다시 실행합니다.',
            path: ['cpu', 'tlb', 'pt', 'disk', 'ram'],
            vpn: 'VPN 3', fail: 'pt', failT: 0.5,
            hud: [
                ['가상 주소', '0x3000', ''],
                ['변환', 'VPN 3 → 없음', 'bad'],
                ['물리 주소', '0xC000', 'bad']
            ],
            deltas: [
                ['~', '들른 곳: 페이지 테이블 → 디스크 → 물리 메모리'],
                ['-', '디스크 읽기: 메모리 접근보다 수백에서 수만 배 느림'],
                ['+', '표를 갱신하고 명령어를 다시 실행']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '폴트 처리에 디스크 읽기가 끼면 그 한 번이 메모리 접근 수만 번 값입니다. '
                    + '폴트가 너무 잦아 일보다 페이지 교체에 시간을 더 쓰는 상태를 스래싱이라 합니다.'
            }
        }
    ];

    for (var si = 1; si < STEPS.length; si++) STEPS[si].focus = '-285 -175 545 330';

    /**
     * 요청이 떠다니는 자리. 블록 윗꼭지라 안의 글자를 가리지 않는다.
     *
     * @param key 블록 이름
     * @returns 점 { x, y }
     */
    function anchor(key) {
        var n = NODES[key];
        var p = PLANE(n.x, n.y - n.hh);
        return { x: p.x, y: p.y };
    }

    /**
     * 블록에서 길이 드나드는 자리.
     *
     * @param key 블록 이름
     * @param dx -1 은 왼쪽, 1 은 오른쪽, 0 은 가운데
     * @param dy -1 은 윗면, 1 은 바닥면
     * @returns 점 { x, y }
     */
    function port(key, dx, dy) {
        var n = NODES[key];
        var y = dy > 0 ? n.y + n.hh * 0.55 + n.body : n.y - n.hh * 0.55;
        return { x: n.x + n.hw * 0.75 * dx, y: dy === 0 ? n.y : y };
    }

    /**
     * 들르는 곳을 같은 길이의 구간으로 나눈 자리 표.
     *
     * @param path 들르는 블록 이름 목록
     * @returns [[구간 끝 시각, x, y], …]
     */
    function pathPts(path) {
        var n = path.length - 1;
        return path.map(function (key, i) {
            var a = anchor(key);
            return [n ? 0.95 * i / n : 0, a.x, a.y];
        });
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
        title: '가상 메모리',
        pad: 16,
        aspect: 1.64,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: 'CPU 와 주소 변환' },
            { tone: 'calm', text: '페이지 테이블' },
            { tone: 'ok', text: '물리 메모리' },
            { tone: 'warn', text: '디스크(스왑)' }
        ],

        /**
         * CPU · TLB · 물리 메모리 윗줄과 페이지 테이블 · 디스크 아랫줄, 주소 쪼개기를 그린다.
         * 요청이 TLB 히트, TLB 미스, 페이지 폴트 중 어디까지 내려가는지 경로와 효과로 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var path = step.path;
            var last = path[path.length - 1];
            ORDER.forEach(function (key) {
                var n = NODES[key];
                n.hw = Math.max(n.minHw, k.textW(n.name, 10.5) / 2 + 24);
            });

            [
                ['cpu', 'tlb', 1, 0, -1, 0, 'accent', null],
                ['tlb', 'ram', 1, 0, -1, 0, 'accent', null],
                ['tlb', 'pt', 1.5, 1, -1, -1, 'calm', '7 6'],
                ['pt', 'disk', 1, 0, -1, 0, 'warn', '7 6'],
                ['disk', 'ram', -1, -1, 1, 1, 'warn', '7 6']
            ].forEach(function (e) {
                var a = port(e[0], e[2], e[3]), b = port(e[1], e[4], e[5]);
                var used = path.indexOf(e[0]) >= 0 && path.indexOf(e[1]) >= 0;
                k.link(svg, {
                    x1: a.x, y1: a.y, x2: b.x, y2: b.y, tone: e[6], head: 9,
                    w: used ? 2.6 : 2, op: used ? 0.85 : 0.3, dash: e[7],
                    arrow: used ? 'end' : 'none'
                });
            });

            ORDER.forEach(function (key) {
                var n = NODES[key];
                var hit = path.indexOf(key);
                var state = hit < 0 ? 'idle' : (key === last ? 'now' : 'done');
                var bad = step.fail === key;
                var rise = state === 'now' ? 9 * k.back(k.seg(t, 0.2, 0.9)) : 0;
                k.box(svg, {
                    cx: n.x, cy: n.y, hw: n.hw, hh: n.hh, body: n.body,
                    tone: bad ? 'bad' : n.tone, state: state, rise: rise
                });
                var lit = state !== 'idle';
                k.icon(svg, {
                    x: n.x, y: n.y - rise - k.u(12), kind: n.icon, size: 13, op: lit ? 0.85 : 0.3
                });
                k.text(svg, {
                    x: n.x, y: n.y - rise + k.u(11), text: n.name, size: 10.5, bold: true, dim: !lit
                });
                if (n.sub) {
                    k.text(svg, {
                        x: n.x + (key === 'tlb' ? -16 : 0), y: n.y + n.hh + n.body + 28,
                        text: n.sub, size: 8.5, dim: !lit, plate: true
                    });
                }
            });

            var cpu = NODES.cpu;
            var splitY = cpu.y + cpu.hh + cpu.body + 10;
            var open = step.key === 'split';
            var vpad = k.u(7), vh = k.textW('가', 9) * 1.45;
            var vw1 = k.textW(step.vpn, 9) + vpad * 2;
            var vw2 = k.textW('Offset', 9) + vpad * 2;
            k.cell(svg, {
                x: cpu.x - vw1 - 2, y: splitY, w: vw1, h: vh,
                tone: 'accent', state: open ? 'now' : 'done'
            });
            k.cell(svg, { x: cpu.x + 2, y: splitY, w: vw2, h: vh, tone: 'calm', state: 'idle' });
            k.text(svg, {
                x: cpu.x - vw1 / 2 - 2, y: splitY + vh / 2, text: step.vpn, size: 9, bold: true
            });
            k.text(svg, {
                x: cpu.x + 2 + vw2 / 2, y: splitY + vh / 2, text: 'Offset', size: 9, dim: !open
            });
            k.text(svg, {
                x: cpu.x, y: splitY + vh + k.u(17), text: '가상 주소', size: 8.5, dim: true
            });

            if (step.fail && t >= step.failT) {
                var f = anchor(step.fail);
                k.fx(svg, { cx: f.x, cy: f.y, r: 12, kind: 'burst', tone: 'bad' });
                k.fxCross(svg, { cx: f.x, cy: f.y, r: 6 });
            }

            var pts = pathPts(path);

            var trail = k.el('g');
            for (var s = 0; s < 6; s++) {
                var q = trace(k, t * (s / 6), pts);
                k.circle(trail, {
                    cx: q.x, cy: q.y, r: 3 + s * 0.8, fill: 'var(--s-accent)', op: 0.05 + s * 0.02
                });
            }
            svg.appendChild(trail);

            if (last === 'ram' && t >= 0.9) {
                var r = anchor('ram');
                k.fx(svg, { cx: r.x, cy: r.y, r: 13, kind: 'pop', tone: 'ok' });
                k.fx(svg, { cx: r.x, cy: r.y, r: 21, kind: 'spot', tone: 'ok' });
            }

            var p = trace(k, t, pts);
            var dot = k.el('g');
            dot.appendChild(k.el('circle', {
                cx: p.x, cy: p.y, r: 14, fill: 'var(--s-accent)', opacity: 0.16,
                filter: 'url(#' + k.uid + '-tight)'
            }));
            k.circle(dot, { cx: p.x, cy: p.y, r: 8, tone: 'accent', w: 2 });
            k.circle(dot, { cx: p.x - 2, cy: p.y - 2.4, r: 2, fill: 'var(--lift)', op: 0.55 });
            svg.appendChild(dot);
        }
    });
})();