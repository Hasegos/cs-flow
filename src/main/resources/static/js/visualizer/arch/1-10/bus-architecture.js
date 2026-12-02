/**
 * 버스 구조 — 2.5D 시각화
 *
 * 주소 · 데이터 · 제어 차선을 가로로 깔고, 네 장치가 같은 차선에 올라타 신호를 주고받는다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HW = 58, HH = 30, BODY = 42;
    var LANE_X0 = -250, LANE_X1 = 260;

    var LANES = {
        addr: { name: 'ADDRESS', note: '단방향', tone: 'accent', y: -56 },
        data: { name: 'DATA',    note: '양방향', tone: 'ok',     y: 0 },
        ctrl: { name: 'CONTROL', note: '양방향', tone: 'warn',   y: 56 }
    };

    var LANE_KEYS = ['addr', 'data', 'ctrl'];

    var NODES = {
        CPU: {
            name: 'CPU', note: '버스 마스터', tone: 'accent', icon: 'chip', cx: -215, cy: -215
        },
        MEM: {
            name: '메모리', note: '슬레이브', tone: 'calm', icon: 'stack', cx:  105, cy: -215
        },
        ARB: { name: '중재기',  note: '사용권을 정한다', tone: 'warn',   icon: 'file',  cx: -105, cy:  150 },
        IO:  {
            name: 'I/O', note: '장치 · DMA', tone: 'calm', icon: 'disk', cx:  215, cy:  150
        }
    };

    var GOALS = [
        '주소 · 데이터 · 제어 버스가 각각 무엇을 나르는지',
        '한 번의 전송에 세 버스가 함께 쓰인다는 것',
        '경로를 나눠 쓰기 때문에 중재가 필요한 이유',
        'DMA 가 사용권을 받아 직접 옮기는 과정'
    ];

    var STEPS = [
        {
            key: 'addr-mem', name: '주소', kind: '원리', goal: 0,
            title: 'CPU 가 주소를 올립니다',
            body: '버스는 CPU · 메모리 · I/O 장치가 함께 쓰는 통신 경로입니다. CPU 가 읽으려는 메모리 주소 '
                + '<code>0x00FF</code> 를 주소 버스에 올립니다. 주소 버스는 CPU 에서 메모리 · I/O 로 가는 단방향입니다.',
            owner: 'CPU',
            flow: [['CPU', 'MEM', 'addr', '0x00FF', 0, 0.85]],
            hud: [
                ['버스 사용권', 'CPU'],
                ['쓰는 차선', '주소'],
                ['거쳐 온 단계', '1 / 8']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '주소선이 n 개면 2ⁿ 개의 주소를 구분합니다. 32개면 4 GiB 입니다.'
            },
            focus: '-470 -270 770 370'
        },
        {
            key: 'ctrl-read', name: 'READ', kind: '원리', goal: 0,
            title: '읽기인지 쓰기인지 알립니다',
            body: '주소만으로는 읽을지 쓸지 알 수 없습니다. 제어 버스로 <code>READ</code> 를 보내 읽기라고 알립니다. '
                + '제어 버스는 Read · Write 외에 인터럽트 요청(IRQ)과 버스 요청(BR) · 승인(BG)도 나릅니다.',
            owner: 'CPU',
            flow: [['CPU', 'MEM', 'ctrl', 'READ', 0, 0.85]],
            hud: [
                ['버스 사용권', 'CPU'],
                ['쓰는 차선', '제어'],
                ['거쳐 온 단계', '2 / 8']
            ],
            deltas: [
                ['~', '쓰는 차선: 주소 → 제어'],
                ['+', '메모리가 읽기 요청임을 알게 된다']
            ],
            focus: '-470 -270 770 370'
        },
        {
            key: 'data-in', name: '데이터', kind: '원리', goal: 1,
            title: '메모리가 값을 돌려줍니다',
            body: '메모리가 그 주소의 값을 데이터 버스에 실어 CPU 로 보냅니다. 데이터 버스는 양방향이고, '
                + '버스 폭(8 · 16 · 32 · 64비트)이 한 번에 옮길 수 있는 크기를 정합니다.',
            owner: 'CPU',
            flow: [['MEM', 'CPU', 'data', 'DATA', 0, 0.85]],
            hud: [
                ['버스 사용권', 'CPU'],
                ['쓰는 차선', '데이터'],
                ['거쳐 온 단계', '3 / 8']
            ],
            deltas: [
                ['~', '방향: CPU → 메모리 에서 메모리 → CPU 로'],
                ['+', '한 번의 읽기에 세 차선이 모두 쓰였다']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '대역폭 = 버스 폭 × 클록 × 클록당 전송 횟수. DDR 은 상승 · 하강 엣지 양쪽에서 보내 클록당 2회입니다.'
            },
            focus: '-470 -270 770 370'
        },
        {
            key: 'addr-io', name: 'I/O 주소', kind: '원리', goal: 1,
            title: 'I/O 장치도 같은 길을 씁니다',
            body: '이번에는 I/O 장치 차례입니다. CPU 가 I/O 포트 주소 <code>0x03F8</code> 을 같은 주소 버스에 올립니다. '
                + '장치마다 전용선을 깔지 않고 한 경로를 나눠 쓰는 것이 버스의 핵심입니다.',
            owner: 'CPU',
            flow: [['CPU', 'IO', 'addr', '0x03F8', 0, 0.85]],
            hud: [
                ['버스 사용권', 'CPU'],
                ['쓰는 차선', '주소'],
                ['거쳐 온 단계', '4 / 8']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '전용선을 깔면 장치가 늘 때마다 배선이 급격히 늘어납니다. 그래서 경로를 나눠 씁니다.'
            },
            focus: '-470 -270 770 540'
        },
        {
            key: 'ctrl-write', name: 'WRITE', kind: '원리', goal: 1,
            title: '이번에는 쓰기입니다',
            body: '제어 버스로 <code>WRITE</code> 를 보내 쓰기라고 알립니다. 주소 · 제어 · 데이터 세 차선이 '
                + '한 번의 전송에 차례로 함께 쓰이는 흐름은 메모리든 I/O 든 같습니다.',
            owner: 'CPU',
            flow: [['CPU', 'IO', 'ctrl', 'WRITE', 0, 0.85]],
            hud: [
                ['버스 사용권', 'CPU'],
                ['쓰는 차선', '제어'],
                ['거쳐 온 단계', '5 / 8']
            ],
            deltas: [
                ['~', '쓰는 차선: 주소 → 제어'],
                ['~', '상대만 메모리에서 I/O 로 바뀌었다']
            ],
            focus: '-470 -270 770 540'
        },
        {
            key: 'data-out', name: '쓰기', kind: '원리', goal: 1,
            title: '같은 차선이 방향을 바꿉니다',
            body: '데이터 버스로 값을 I/O 장치에 보냅니다. 앞에서는 같은 차선이 메모리 → CPU 였고 지금은 CPU → I/O '
                + '입니다. 방향이 그때그때 바뀌는 것이 양방향 버스입니다.',
            owner: 'CPU',
            flow: [['CPU', 'IO', 'data', 'DATA', 0, 0.85]],
            hud: [
                ['버스 사용권', 'CPU'],
                ['쓰는 차선', '데이터'],
                ['거쳐 온 단계', '6 / 8']
            ],
            focus: '-470 -270 770 540'
        },
        {
            key: 'request', name: '버스 요청', kind: '트레이드오프', goal: 2,
            title: '한 번에 한 장치만 보냅니다',
            body: '경로를 나눠 쓰기 때문에 한 번에 한 장치만 보낼 수 있습니다. I/O 장치가 DMA 로 직접 전송하려고 '
                + '제어 버스로 버스 요청(BR)을 올리고, 중재기가 이 요청을 받습니다.',
            owner: 'CPU',
            flow: [['IO', 'ARB', 'ctrl', 'BR 요청', 0, 0.85]],
            hud: [
                ['버스 사용권', 'CPU'],
                ['쓰는 차선', '제어'],
                ['거쳐 온 단계', '7 / 8']
            ],
            deltas: [
                ['+', 'I/O 가 버스 마스터가 되겠다고 요청'],
                ['-', '승인이 나기 전에는 보낼 수 없다']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: 'DMA 컨트롤러도 버스 마스터입니다. 중재가 필요한 이유 가운데 하나가 바로 DMA 입니다.'
            },
            focus: '-470 -100 770 350'
        },
        {
            key: 'grant', name: '승인 · DMA', kind: '정리', goal: 3,
            title: '사용권을 넘겨 줍니다',
            body: '중재기가 버스 승인(BG)을 내주면 I/O 는 CPU 를 거치지 않고 데이터 버스로 메모리에 직접 씁니다. '
                + '중앙집중식은 중재기 하나가 순서를 정하고, 분산식은 장치들이 스스로 정합니다.',
            owner: 'I/O (DMA)',
            flow: [
                ['ARB', 'IO', 'ctrl', 'BG 승인', 0, 0.45],
                ['IO', 'MEM', 'data', 'DMA 전송', 0.5, 1]
            ],
            hud: [
                ['버스 사용권', 'I/O (DMA)', 'warn'],
                ['쓰는 차선', '제어 → 데이터'],
                ['거쳐 온 단계', '8 / 8']
            ],
            deltas: [
                ['~', '버스 사용권: CPU → I/O (DMA)'],
                ['+', 'CPU 를 거치지 않고 메모리에 쓴다']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: 'DMA 가 버스를 쓰는 순간 CPU 의 메모리 접근은 한 사이클 늦어집니다. 대용량 전송에서는 얻는 쪽이 큽니다.'
            }
        }
    ];

    /**
     * 장치가 차선에 닿는 높이. 위쪽 장치는 옆면 아래, 아래쪽 장치는 윗면 위에서 내려온다.
     *
     * @param n 장치
     * @returns 차선에 닿는 y
     */
    function tap(n) {
        return n.cy < 0 ? n.cy + HH + BODY : n.cy - HH;
    }

    /**
     * 출발 장치 → 차선 → 도착 장치로 꺾이는 길.
     *
     * @param from 출발 장치
     * @param to 도착 장치
     * @param lane 지나는 차선
     * @returns 꺾이는 점 목록 [[x, y], …]
     */
    function route(from, to, lane) {
        return [[from.cx, tap(from)], [from.cx, lane.y], [to.cx, lane.y], [to.cx, tap(to)]];
    }

    /**
     * 꺾인 길에서 길이 비율 f 에 해당하는 점.
     *
     * @param pts 꺾이는 점 목록 [[x, y], …]
     * @param f 길 전체에서의 비율 0~1
     * @returns 그 자리의 점 { x, y }
     */
    function at(pts, f) {
        var lens = [], total = 0, i;
        for (i = 0; i < pts.length - 1; i++) {
            lens.push(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]));
            total += lens[i];
        }
        var want = total * f;
        for (i = 0; i < lens.length; i++) {
            if (want <= lens[i] || i === lens.length - 1) {
                var r = lens[i] ? Math.min(1, want / lens[i]) : 0;
                return {
                    x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r,
                    y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r
                };
            }
            want -= lens[i];
        }
        return { x: pts[0][0], y: pts[0][1] };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '버스 구조',
        pad: 16,
        aspect: 1.6,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '주소 버스' },
            { tone: 'ok', text: '데이터 버스' },
            { tone: 'warn', text: '제어 버스' }
        ],

        /**
         * 주소 · 데이터 · 제어 차선 위에 네 장치를 놓고, 단계의 신호가 차선을 따라 가는 모습을 그린다.
         * 버스 요청 단계는 I/O 장치의 요청(BR)을, 마지막 단계는 승인과 DMA 효과를 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var hotLane = {}, hotNode = {};
            step.flow.forEach(function (f) {
                hotLane[f[2]] = true;
                hotNode[f[0]] = true;
                hotNode[f[1]] = true;
            });

            Object.keys(NODES).forEach(function (key) {
                var n = NODES[key];
                k.line(svg, {
                    x1: n.cx, y1: tap(n), x2: n.cx, y2: n.cy < 0 ? LANES.ctrl.y : LANES.addr.y,
                    tone: 'calm', w: 1.4, dash: '5 5', op: 0.34
                });
            });

            LANE_KEYS.forEach(function (key) {
                var L = LANES[key];
                var on = hotLane[key];
                k.cell(svg, {
                    x: LANE_X0, y: L.y - 6, w: LANE_X1 - LANE_X0, h: 12, r: 4,
                    tone: L.tone, state: on ? 'now' : 'idle'
                });
                k.text(svg, {
                    x: LANE_X0 - 12, y: L.y, anchor: 'end',
                    text: L.name + ' · ' + L.note, size: 9.5, bold: true,
                    tone: L.tone, op: on ? 1 : 0.5
                });
            });

            Object.keys(NODES).forEach(function (key) {
                var n = NODES[key];
                var was = prev && prev.flow.some(function (f) {
                    return f[0] === key || f[1] === key;
                });
                var state = hotNode[key] ? 'now' : (was ? 'done' : 'idle');
                var rise = state === 'now' ? 9 * k.back(k.seg(t, 0.15, 0.85))
                    : (was ? 9 * (1 - k.ez(k.seg(t, 0, 0.5))) : 0);
                k.box(svg, {
                    cx: n.cx, cy: n.cy, hw: HW, hh: HH, body: BODY,
                    tone: n.tone, state: state, rise: rise
                });
                var lit = state !== 'idle';
                var y = n.cy - rise;
                k.icon(svg, {
                    x: n.cx, y: y - k.u(12), kind: n.icon, size: 13, op: lit ? 0.85 : 0.3
                });
                k.text(svg, {
                    x: n.cx, y: y + k.u(11), text: n.name, size: 10.5, bold: true, dim: !lit
                });
                k.text(svg, {
                    x: n.cx - 74, y: n.cy + HH + BODY + 30, text: n.note,
                    size: 8.5, dim: !lit, plate: true
                });
            });

            if (step.key === 'request') {
                k.mark(k.circle(svg, {
                    cx: NODES.IO.cx, cy: NODES.IO.cy + HH + BODY + 32, r: 3.6, tone: 'warn'
                }), 'wait');
            }

            var live = -1;
            step.flow.forEach(function (f, i) {
                if (t >= f[4]) live = i;
            });
            step.flow.forEach(function (f, i) {
                if (t < f[4]) return;
                var from = NODES[f[0]], to = NODES[f[1]], L = LANES[f[2]];
                var pts = route(from, to, L);
                for (var j = 0; j < pts.length - 1; j++) {
                    k.link(svg, {
                        x1: pts[j][0], y1: pts[j][1], x2: pts[j + 1][0], y2: pts[j + 1][1],
                        tone: L.tone, w: i === live ? 2.8 : 2, op: i === live ? 0.92 : 0.3, head: 9,
                        arrow: j === pts.length - 2 && i === live ? 'end' : 'none'
                    });
                }
                if (i !== live) return;
                var p = at(pts, k.ez(k.seg(t, f[4], f[5])));
                k.circle(svg, { cx: p.x, cy: p.y, r: 7.5, tone: L.tone, w: 2 });
                k.circle(svg, { cx: p.x - 2, cy: p.y - 2.4, r: 2, fill: 'var(--lift)', op: 0.55 });
                k.text(svg, {
                    x: (from.cx + to.cx) / 2, y: L.y + 22,
                    text: f[3], size: 9, bold: true, tone: L.tone
                });
            });

            if (step.key === 'grant') {
                k.fx(svg, {
                    cx: NODES.IO.cx, cy: NODES.IO.cy, r: 16,
                    kind: 'moved', tone: 'warn'
                });
            }
        }
    });
})();