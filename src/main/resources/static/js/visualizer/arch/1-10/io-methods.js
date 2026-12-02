/**
 * I/O 방식 — 2.5D 시각화
 *
 * 시스템 버스를 가운데에 깔고, 같은 전송을 세 방식으로 돌려 CPU 가 얼마나 묶이는지 비교한다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var BLOCKS = 4;

    var NODES = {
        CPU:  {
            name: 'CPU', note: '명령을 내리는 쪽', tone: 'accent', icon: 'chip', gx: -4.5, top: true
        },
        INTC: {
            name: 'INTC', note: '인터럽트 제어기', tone: 'warn', icon: 'bolt', gx:  4.5, top: true
        },
        DEV:  {
            name: 'DEV', note: '장치 컨트롤러', tone: 'ok', icon: 'disk', gx: -1, top: false
        },
        MEM:  {
            name: '메모리', note: 'RAM', tone: 'calm', icon: 'stack', gx:  5.5, top: false
        }
    };

    var GOALS = [
        '장치가 느려서 생기는 문제와 폴링의 낭비',
        '인터럽트가 기다리는 시간을 돌려주는 방식',
        'DMA 가 데이터 이동까지 가져가는 구조',
        '세 방식이 CPU 를 얼마나 쓰는지의 차이'
    ];

    var STEPS = [
        {
            key: 'why', name: '왜', kind: '원리', goal: 0,
            title: '장치는 CPU 보다 훨씬 느립니다',
            body: '입출력 장치는 CPU 보다 훨씬 느리고, 언제 끝날지도 장치마다 다릅니다. 그 완료를 CPU 가 직접 기다릴지, '
                + '장치가 알려 주게 할지, 데이터 옮기는 일까지 넘길지에 따라 세 방식이 갈립니다.',
            flow: [], cpu: 0,
            hud: [
                ['방식', '시작 전'],
                ['CPU 점유', '—'],
                ['인터럽트 횟수', '0 회']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '같은 전송을 두고 CPU 를 얼마나 쓰는지가 세 방식의 차이입니다.'
            },
            value: 0
        },
        {
            key: 'pio', name: '프로그램 I/O', kind: '문제', goal: 0,
            title: 'CPU 가 직접 기다립니다',
            body: 'CPU 가 장치의 상태 레지스터를 반복해서 읽습니다(폴링). 구현은 가장 단순하지만 전송이 끝날 때까지 '
                + 'CPU 가 다른 일을 못 합니다. 장치가 1 ms 걸린다면 3 GHz CPU 는 그동안 약 300만 사이클을 상태 확인에 씁니다.',
            cpu: 1, held: 'CPU',
            flow: [['CPU', 'DEV', '상태?', 'accent', 0, 0.25], [
                'DEV', 'CPU', '아직', 'warn', 0.3, 0.55
            ],
                   ['CPU', 'DEV', '상태?', 'accent', 0.6, 0.8], [
                       'DEV', 'CPU', '아직', 'warn', 0.85, 1
                   ]],
            hud: [
                ['방식', 'Programmed I/O'],
                ['CPU 점유', '100%', 'bad'],
                ['인터럽트 횟수', '0 회']
            ],
            deltas: [
                ['-', 'CPU 점유: 전송 내내 100%'],
                ['+', '구현은 가장 단순하다']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '이벤트 하나를 기다리느라 CPU 가 통째로 묶입니다. 인터럽트를 한 번도 쓰지 않는 대가입니다.'
            },
            value: 0
        },
        {
            key: 'irq', name: '인터럽트 구동', kind: '원리', goal: 1,
            title: '끝나면 장치가 알려 줍니다',
            body: 'CPU 는 I/O 명령만 내리고 바로 다른 일로 돌아갑니다. 장치가 끝나면 인터럽트 컨트롤러를 거쳐 CPU 에 '
                + '알립니다. 폴링 낭비는 사라지지만, 데이터를 옮기는 일은 여전히 CPU 가 합니다.',
            cpu: 0.32,
            flow: [['CPU', 'DEV', 'I/O 명령', 'accent', 0, 0.25], [
                'DEV', 'INTC', 'IRQ', 'warn', 0.5, 0.75
            ],
                   ['INTC', 'CPU', 'IRQ', 'warn', 0.78, 1]],
            hud: [
                ['방식', 'Interrupt-Driven'],
                ['CPU 점유', '명령 + ISR', 'warn'],
                ['인터럽트 횟수', '1,024 회', 'warn']
            ],
            deltas: [
                ['~', 'CPU 점유: 100% → 명령 + ISR'],
                ['+', '기다리는 동안 다른 일을 한다'],
                ['-', '데이터는 아직 CPU 가 옮긴다']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '4 KB 블록을 4바이트마다 인터럽트가 걸리는 장치로 옮기면 1,024번의 인터럽트가 필요합니다.'
            },
            value: 1024
        },
        {
            key: 'dma', name: 'DMA 전송', kind: '트레이드오프', goal: 2,
            title: '데이터 옮기기까지 넘깁니다',
            body: 'CPU 는 DMA 컨트롤러에 출발지 · 목적지 · 전송 크기만 설정합니다. 그 뒤 DMA 가 버스를 직접 잡아 '
                + '장치와 메모리 사이로 블록을 옮기고, CPU 는 그동안 다른 일을 합니다.',
            cpu: 0.12,
            flow: [['CPU', 'DEV', 'DMA 설정', 'accent', 0, 0.2], [
                'DEV', 'MEM', '블록', 'ok', 0.25, 0.4
            ],
                   ['DEV', 'MEM', '블록', 'ok', 0.4, 0.55], ['DEV', 'MEM', '블록', 'ok', 0.55, 0.7],
                   ['DEV', 'MEM', '블록', 'ok', 0.7, 0.85]],
            hud: [
                ['방식', 'DMA'],
                ['CPU 점유', '설정만', 'good'],
                ['인터럽트 횟수', '0 회', 'good']
            ],
            deltas: [
                ['~', '전송 주체: CPU → DMA 컨트롤러'],
                ['-', 'CPU 점유: 명령 + ISR → 설정만']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: 'DMA 가 버스를 쓰는 순간에는 CPU 의 메모리 접근이 한 사이클 늦어집니다(사이클 스틸링).'
            },
            value: 0
        },
        {
            key: 'done', name: '완료 알림', kind: '정리', goal: 3,
            title: '끝났을 때 한 번만 부릅니다',
            body: '전송이 끝나면 DMA 가 인터럽트 컨트롤러를 거쳐 완료 인터럽트를 한 번 보냅니다. CPU 는 결과만 '
                + '확인합니다. 블록당 인터럽트가 1,024번에서 1번으로 줄었습니다.',
            cpu: 0.22,
            flow: [
                ['DEV', 'INTC', '완료 IRQ', 'warn', 0, 0.45],
                ['INTC', 'CPU', '완료 IRQ', 'warn', 0.45, 0.9]
            ],
            hud: [
                ['방식', 'DMA'],
                ['CPU 점유', 'ISR 만', 'good'],
                ['인터럽트 횟수', '1 회', 'good']
            ],
            deltas: [
                ['-', '인터럽트 횟수: 1,024 → 1 회'],
                ['~', 'CPU 가 하는 일: 설정과 완료 처리뿐']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: 'DMA 를 써도 CPU 가 완전히 빠지지는 않습니다. 빠지는 것은 한 단위씩 옮기는 일입니다.'
            },
            value: 1
        }
    ];

    /**
     * 글자 크기(e = 한 글자 폭)에 맞춘 배치. 장치 자리, 버스 높이, 버스 양 끝을 e 의 배수로 정한다.
     *
     * @param k 그리기 도구 묶음(kit)
     * @returns { e, hw, hh, body, busY, busX0, busX1, nodes: 장치 키 → { x, cy, tap } }
     */
    function layout(k) {
        var e = k.textW('가', 9);
        var hw = e * 2.4, hh = e * 0.9, body = hh + e * 1.15 + 4;
        var busY = hh + body + e * 2.2;
        var botCy = busY + hh + e * 3.4;
        var L = {
            e: e, hw: hw, hh: hh, body: body, busY: busY, busX0: -e * 10.2, busX1: e * 11.7,
            nodes: {}
        };
        Object.keys(NODES).forEach(function (key) {
            var n = NODES[key];
            var cy = n.top ? 0 : botCy;
            L.nodes[key] = { x: n.gx * e, cy: cy, tap: n.top ? cy + hh + body : cy - hh };
        });
        return L;
    }

    /**
     * 출발 장치 → 버스 → 도착 장치로 꺾이는 길. 모든 전송이 이 버스를 지난다.
     *
     * @param L layout 이 낸 배치
     * @param from 출발 장치 키
     * @param to 도착 장치 키
     * @returns 꺾이는 점 목록 [[x, y], …]
     */
    function route(L, from, to) {
        var a = L.nodes[from], b = L.nodes[to];
        return [[a.x, a.tap], [a.x, L.busY], [b.x, L.busY], [b.x, b.tap]];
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

    /**
     * 메모리에 쌓인 DMA 블록 칸 수.
     *
     * @param step 지금 단계
     * @param t 0~1 진행도
     * @returns 쌓인 칸 수
     */
    function slotsAt(step, t) {
        if (step.key === 'done') return BLOCKS;
        if (step.key !== 'dma') return 0;
        var n = 0;
        for (var i = 0; i < BLOCKS; i++) if (t >= 0.4 + i * 0.15) n++;
        return n;
    }

    /**
     * CPU 점유 막대. 왼쪽 아래 빈 자리에 놓고, CPU 가 붙들린 단계에는 CPU 옆에 붙들림 표시를 단다.
     *
     * @param svg 그릴 부모 요소
     * @param step 지금 단계
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 묶음(kit)
     * @param L layout 이 낸 배치
     */
    function drawCpuMeter(svg, step, t, k, L) {
        var e = L.e, cpu = L.nodes.CPU;
        var barW = e * 5.4, barH = e * 0.9;
        var bx = L.busX0 + e * 0.4, by = L.nodes.DEV.cy + e * 0.4;
        k.text(svg, {
            x: bx, y: by - e * 1.2, anchor: 'start', text: 'CPU 점유', size: 8.5, dim: true
        });
        k.cell(svg, { x: bx, y: by, w: barW, h: barH, r: 4, tone: 'calm', state: 'idle' });
        if (step.cpu > 0.01) {
            k.cell(svg, {
                x: bx, y: by, w: barW * step.cpu * k.ez(k.seg(t, 0, 0.6)), h: barH, r: 4,
                tone: step.cpu > 0.6 ? 'bad' : 'ok', state: 'now'
            });
        }
        if (step.held) {
            k.mark(k.circle(svg, {
                cx: cpu.x + L.hw + e * 0.7, cy: cpu.cy, r: 3.6, tone: 'bad'
            }), 'held');
        }
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'I/O 방식',
        pad: 16,
        aspect: 1.2,
        goals: GOALS,
        steps: STEPS,
        countIndex: 2,
        countUnit: '회',
        legend: [
            { tone: 'accent', text: 'CPU 가 직접 하는 일' },
            { tone: 'ok', text: '장치 · DMA 가 하는 일' },
            { tone: 'warn', text: '기다림과 인터럽트' }
        ],

        /**
         * 시스템 버스와 CPU · 장치 · 메모리를 그리고, 단계별 전송 방식의 신호 흐름을 보인다.
         * CPU 점유 막대로 얼마나 묶이는지 견주고, 완료 단계에서 CPU 에 효과를 낸다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var L = layout(k), e = L.e;
            var hotNode = {};
            step.flow.forEach(function (f) {
                hotNode[f[0]] = true;
                hotNode[f[1]] = true;
            });

            Object.keys(NODES).forEach(function (key) {
                var n = L.nodes[key];
                k.line(svg, {
                    x1: n.x, y1: n.tap, x2: n.x, y2: L.busY,
                    tone: 'calm', w: 1.4, dash: '5 5', op: 0.34
                });
            });

            k.cell(svg, {
                x: L.busX0, y: L.busY - 6, w: L.busX1 - L.busX0, h: 12, r: 4,
                tone: 'calm', state: step.flow.length ? 'now' : 'idle'
            });
            k.text(svg, {
                x: L.busX1 - e * 6.8, y: L.busY - e * 1.2, anchor: 'start',
                text: 'SYSTEM BUS', size: 9.5, bold: true, tone: 'calm'
            });

            Object.keys(NODES).forEach(function (key) {
                var d = NODES[key], n = L.nodes[key];
                var was = prev && prev.flow.some(function (f) {
                    return f[0] === key || f[1] === key;
                });
                var state = hotNode[key] ? 'now' : (was ? 'done' : 'idle');
                var rise = state === 'now' ? 9 * k.back(k.seg(t, 0.15, 0.85))
                    : (was ? 9 * (1 - k.ez(k.seg(t, 0, 0.5))) : 0);
                k.box(svg, {
                    cx: n.x, cy: n.cy, hw: L.hw, hh: L.hh, body: L.body,
                    tone: d.tone, state: state, rise: rise
                });
                var lit = state !== 'idle';
                k.icon(svg, {
                    x: n.x, y: n.cy - rise, kind: d.icon, size: 13, op: lit ? 0.85 : 0.3
                });
                k.text(svg, {
                    x: n.x, y: n.cy + L.hh + L.body / 2 + 1 - rise, text: d.name, size: 10.5,
                    bold: true, dim: !lit
                });
                var noteY = d.top ? n.cy - L.hh - e * 1.3 - rise : n.cy + L.hh + L.body + e * 1.4;
                k.text(svg, { x: n.x, y: noteY, text: d.note, size: 8.5, dim: !lit });
            });

            drawCpuMeter(svg, step, t, k, L);

            var mem = L.nodes.MEM, slots = slotsAt(step, t);
            var slot = e * 1.1, pitch = e * 1.4;
            var sx = mem.x - (BLOCKS * pitch - (pitch - slot)) / 2;
            var sy = mem.cy + L.hh + L.body + e * 2.6;
            for (var si = 0; si < BLOCKS; si++) {
                k.cell(svg, {
                    x: sx + si * pitch, y: sy, w: slot, h: slot, r: 3,
                    tone: 'ok', state: si < slots ? 'now' : 'idle'
                });
            }
            k.text(svg, { x: mem.x, y: sy + slot + e * 1.2, text: '옮겨진 블록', size: 8.5, dim: true });

            var live = -1;
            step.flow.forEach(function (f, i) {
                if (t >= f[4]) live = i;
            });
            step.flow.forEach(function (f, i) {
                if (t < f[4]) return;
                var pts = route(L, f[0], f[1]);
                for (var j = 0; j < pts.length - 1; j++) {
                    k.link(svg, {
                        x1: pts[j][0], y1: pts[j][1], x2: pts[j + 1][0], y2: pts[j + 1][1],
                        tone: f[3], w: i === live ? 2.8 : 2, op: i === live ? 0.92 : 0.3, head: 9,
                        arrow: j === pts.length - 2 && i === live ? 'end' : 'none'
                    });
                }
                if (i !== live) return;
                var p = at(pts, k.ez(k.seg(t, f[4], f[5])));
                k.circle(svg, { cx: p.x, cy: p.y, r: 7.5, tone: f[3], w: 2 });
                k.circle(svg, { cx: p.x - 2, cy: p.y - 2.4, r: 2, fill: 'var(--lift)', op: 0.55 });
                k.text(svg, {
                    x: (L.nodes[f[0]].x + L.nodes[f[1]].x) / 2, y: L.busY + e * 1.5,
                    text: f[2], size: 9, bold: true, tone: f[3], plate: true
                });
            });

            if (step.key === 'done') {
                k.fx(svg, {
                    cx: L.nodes.CPU.x, cy: L.nodes.CPU.cy, r: e * 1.2, kind: 'pop', tone: 'ok'
                });
            }
        }
    });
})();