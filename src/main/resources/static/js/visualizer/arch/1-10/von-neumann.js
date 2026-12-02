/**
 * 폰 노이만 구조 — 2.5D 시각화
 *
 * CPU · 메모리 · 입출력 장치를 통로 하나로 잇고, 명령어와 데이터가 그 통로를 번갈아 지난다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var PARTS = [
        { key: 'cpu', name: 'CPU',       sub: 'ALU · CU · 레지스터',
            tone: 'accent', icon: 'chip',  cx: -135, cy: 0,   hw: 78, hh: 34, body: 34 },
        { key: 'mem', name: '메모리',     sub: '명령어 + 데이터',
            tone: 'calm',   icon: 'stack', cx: 135,  cy: 0,   hw: 78, hh: 34, body: 34 },
        { key: 'io',  name: '입출력 장치', sub: '키보드 · 화면 · 디스크',
            tone: 'calm',   icon: 'file',  cx: -135, cy: 178, hw: 78, hh: 34, body: 34 }
    ];

    var LANES = [
        { key: 'addr', tone: 'accent', y: -12 },
        { key: 'data', tone: 'ok',     y: 8 },
        { key: 'ctrl', tone: 'warn',   y: 28 }
    ];

    var BUS_L = -57, BUS_R = 57;
    var TABLE_X = 36, TABLE_Y = 152;

    var CELLS = [
        { addr: '0x00', val: 'LOAD R1,[0x10]',  tone: 'warn' },
        { addr: '0x02', val: 'ADD  R1,[0x11]',  tone: 'warn' },
        { addr: '0x04', val: 'STORE R1,[0x12]', tone: 'warn' },
        { addr: '0x10', val: '7',               tone: 'ok' },
        { addr: '0x11', val: '3',               tone: 'ok' },
        { addr: '0x12', val: '?',               tone: 'ok' }
    ];

    var GOALS = [
        '명령어와 데이터를 한 메모리에 두는 프로그램 내장 방식',
        '인출 · 해독 · 실행이 버스를 어떻게 쓰는지',
        '통로 하나가 성능을 묶는 폰 노이만 병목',
        '요즘 CPU 가 그 병목을 줄이는 방법'
    ];

    var STEPS = [
        {
            key: 'stored', name: '내장', kind: '원리', goal: 0,
            title: '프로그램을 메모리에 넣어 둡니다',
            body: '명령어와 데이터를 같은 메모리에 담고, CPU 가 주소 순서대로 꺼내 실행합니다. '
                + '배선을 다시 하지 않고 메모리 내용만 바꾸면 다른 일을 하게 됩니다.',
            cell: -1,
            hud: [
                ['지금 하는 일', '시작 전', ''],
                ['버스에 흐르는 것', '없음', ''],
                ['버스 전송', '0 회', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '프로그램을 바꾸는 일이 메모리 내용을 바꾸는 일이 됩니다.'
            },
            value: 0
        },
        {
            key: 'fetch-addr', name: '주소', kind: '원리', goal: 1,
            title: 'PC 의 주소를 메모리에 보냅니다',
            body: '다음에 실행할 주소 <code>0x00</code> 을 주소 버스에 올립니다. 인출(fetch)의 첫 걸음입니다.',
            hot: ['cpu', 'mem'], lane: 'addr', toMem: true, chip: '0x00', cell: 0,
            hud: [
                ['지금 하는 일', '인출 — 주소 보내기', 'good'],
                ['버스에 흐르는 것', '주소 0x00', ''],
                ['버스 전송', '1 회', '']
            ],
            deltas: [
                ['~', '버스에 흐르는 것: 없음 → 주소'],
                ['+', '메모리가 0x00 칸을 고릅니다']
            ],
            value: 1
        },
        {
            key: 'fetch-get', name: '명령어', kind: '원리', goal: 1,
            title: '메모리가 명령어를 돌려줍니다',
            body: '<code>0x00</code> 칸의 <code>LOAD R1,[0x10]</code> 가 같은 버스를 거꾸로 타고 CPU 로 들어와 '
                + '명령어 레지스터(IR)에 담깁니다.',
            hot: ['cpu', 'mem'], lane: 'ctrl', toMem: false, chip: 'LOAD', cell: 0,
            hud: [
                ['지금 하는 일', '인출 — 명령어 받기', 'good'],
                ['버스에 흐르는 것', '명령어', ''],
                ['버스 전송', '2 회', '']
            ],
            deltas: [
                ['~', '방향: CPU → 메모리 → CPU'],
                ['~', '버스 전송: 1 → 2 회']
            ],
            value: 2
        },
        {
            key: 'decode', name: '해독', kind: '원리', goal: 1,
            title: 'CU 가 명령어를 해석합니다',
            body: '제어 장치가 연산 코드와 피연산자를 가릅니다. 이 단계는 CPU 안에서 끝나므로 버스를 쓰지 않습니다.',
            hot: ['cpu'], cell: 0,
            hud: [
                ['지금 하는 일', '해독', 'good'],
                ['버스에 흐르는 것', '없음', ''],
                ['버스 전송', '2 회', '']
            ],
            deltas: [
                ['~', '버스에 흐르는 것: 명령어 → 없음'],
                ['+', 'CPU 안에서만 일어납니다']
            ],
            value: 2
        },
        {
            key: 'exec', name: '데이터', kind: '원리', goal: 1,
            title: '피연산자를 읽어 옵니다',
            body: '피연산자 주소 <code>0x10</code> 을 다시 주소 버스로 보내고, 그 칸의 값 <code>7</code> 을 '
                + '데이터 버스로 받습니다. 명령어 하나에 버스를 두 번 더 씁니다.',
            hot: ['cpu', 'mem'], lane: 'data', toMem: false, chip: '7', cell: 3,
            hud: [
                ['지금 하는 일', '실행 — 값 읽기', 'warn'],
                ['버스에 흐르는 것', '데이터 7', ''],
                ['버스 전송', '4 회', 'warn']
            ],
            deltas: [
                ['~', '버스 전송: 2 → 4 회'],
                ['-', '명령어 한 개에 버스를 네 번 씁니다']
            ],
            value: 4
        },
        {
            key: 'store', name: '쓰기', kind: '원리', goal: 1,
            title: '결과를 메모리에 씁니다',
            body: '<code>STORE</code> 는 방향만 반대입니다. 주소 <code>0x12</code> 와 값 <code>10</code> 이 '
                + '같은 버스를 타고 메모리로 갑니다.',
            hot: ['cpu', 'mem'], lane: 'data', toMem: true, chip: '10', cell: 5, wrote: true,
            hud: [
                ['지금 하는 일', '실행 — 값 쓰기', 'warn'],
                ['버스에 흐르는 것', '데이터 10', ''],
                ['버스 전송', '6 회', 'warn']
            ],
            deltas: [
                ['~', '0x12 칸: ? → 10'],
                ['~', '버스 전송: 4 → 6 회']
            ],
            value: 6
        },
        {
            key: 'bottleneck', name: '병목', kind: '트레이드오프', goal: 2,
            title: '통로가 하나뿐입니다',
            body: '명령어도 데이터도 이 버스 하나로만 오갑니다. CPU 가 아무리 빨라도 버스는 한 번에 하나씩만 '
                + '실어 나르니, 성능이 여기서 막힙니다. 이것을 폰 노이만 병목이라고 부릅니다.',
            hot: ['cpu', 'mem'], cell: -1, jam: true, wrote: true,
            hud: [
                ['지금 하는 일', '기다림', 'bad'],
                ['버스에 흐르는 것', '차례를 기다림', 'bad'],
                ['버스 전송', '6 회', 'bad']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '병목은 메모리가 느려서만 생기는 것이 아니라, 통로 하나가 명령어와 데이터를 '
                    + '모두 실어 나르면서 생기는 대역폭과 지연의 한계입니다.'
            },
            value: 6
        },
        {
            key: 'harvard', name: '하버드', kind: '정리', goal: 3,
            title: '요즘 CPU 가 쓰는 타협',
            body: '명령어를 담는 캐시와 데이터를 담는 캐시를 따로 두고, 메인 메모리는 하나로 둡니다. '
                + '수정된 하버드 구조라고 하며, 겉은 폰 노이만 구조이고 안쪽만 나눈 셈입니다.',
            hot: ['cpu', 'mem'], cell: -1, split: true, wrote: true,
            hud: [
                ['지금 하는 일', '정리', ''],
                ['버스에 흐르는 것', '명령어 / 데이터 따로', 'good'],
                ['버스 전송', '6 회', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '프로그램 내장 방식은 그대로 두고, 통로만 늘려 병목을 줄입니다.'
            },
            value: 6
        }
    ];

    /**
     * 버스를 타고 가는 값. 둥근 칸 안에 짧은 값만 넣는다.
     *
     * @param svg 그릴 부모 요소
     * @param k 그리기 도구 묶음(kit)
     * @param x 가운데 x
     * @param y 가운데 y
     * @param label 칸 안의 글
     * @param tone 톤
     */
    function chip(svg, k, x, y, label, tone) {
        var h = k.textW('가', 9) * 1.5;
        var w = k.textW(label, 9) + h * 0.7;
        k.cell(svg, { x: x - w / 2, y: y - h / 2, w: w, h: h, r: h / 2, tone: tone, state: 'now' });
        k.text(svg, { x: x, y: y, text: label, size: 9, bold: true });
    }

    /**
     * 메모리 칸 하나의 높이. 글자 크기를 따라간다.
     *
     * @param k 그리기 도구 묶음(kit)
     * @returns 높이
     */
    function cellH(k) {
        return k.textW('가', 8) * 1.55;
    }

    /**
     * 메모리 칸 i 의 왼쪽 위 y. 메모리 블록 아래에 세로로 쌓는다.
     *
     * @param k 그리기 도구 묶음(kit)
     * @param i 메모리 칸 번호
     * @returns 위쪽 y
     */
    function cellY(k, i) {
        return TABLE_Y + i * (cellH(k) + 4);
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '폰 노이만 구조',
        pad: 8,
        aspect: 1.15,
        minW: 460,
        goals: GOALS,
        steps: STEPS,
        countIndex: 2,
        countUnit: '회',
        legend: [
            { tone: 'accent', text: 'CPU · 주소' },
            { tone: 'warn', text: '명령어' },
            { tone: 'ok', text: '데이터' },
            { tone: 'bad', text: '하나뿐인 버스' }
        ],

        /**
         * CPU · 메모리 · 입출력 장치와 주소 · 데이터 · 제어 통로를 그린다.
         * 병목 단계는 통로 하나에 몰리는 모습을, 하버드 단계는 CPU 쪽의 명령어 · 데이터 캐시를 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var idle = !step.hot;

            k.link(svg, {
                x1: -135, y1: 112, x2: -135, y2: 142,
                tone: 'calm', w: 2, op: 0.4, dash: '6 6', arrow: 'both', head: 8
            });

            LANES.forEach(function (L) {
                var on = step.lane === L.key;
                var back = on && step.toMem === false;
                k.link(svg, {
                    x1: back ? BUS_R : BUS_L, y1: L.y,
                    x2: back ? BUS_L : BUS_R, y2: L.y,
                    tone: step.jam ? 'bad' : (on ? L.tone : 'calm'),
                    w: on || step.jam ? 3 : 1.8, op: on || step.jam ? 0.95 : 0.3,
                    dash: on || step.jam ? null : '6 6', arrow: on ? 'end' : 'none', head: 9
                });
            });
            k.text(svg, {
                x: 0, y: -56, text: step.jam ? '여기 하나에 몰립니다' : '버스 — 통로는 이것 하나',
                size: 9, bold: !!step.jam, tone: step.jam ? 'bad' : undefined, dim: !step.jam,
                plate: true
            });

            PARTS.forEach(function (P) {
                var state = idle ? 'idle' : (step.hot.indexOf(P.key) >= 0 ? 'now' : 'idle');
                k.box(svg, {
                    cx: P.cx, cy: P.cy, hw: P.hw, hh: P.hh, body: P.body,
                    tone: P.tone, state: state
                });
                var lit = idle || state === 'now';
                k.icon(svg, {
                    x: P.cx, y: P.cy - 15, kind: P.icon, size: 13, op: lit ? 0.85 : 0.3
                });
                k.text(svg, {
                    x: P.cx, y: P.cy + 10, text: P.name, size: 10.5, bold: true, dim: !lit
                });
                k.text(svg, {
                    x: P.cx, y: P.cy + P.hh + P.body + 30,
                    text: P.sub, size: 8.5, dim: !lit, plate: true
                });
            });

            var h = cellH(k), pad = k.u(5), gap = k.u(7), aw = 0, vw = 0;
            CELLS.forEach(function (C, i) {
                aw = Math.max(aw, k.textW(C.addr, 8));
                vw = Math.max(vw, k.textW((i === 5 && step.wrote) ? '10' : C.val, 8));
            });
            var cw = pad * 2 + aw + gap + vw;
            k.text(svg, {
                x: TABLE_X + cw / 2, y: TABLE_Y - 16, text: '같은 메모리에 함께 있습니다',
                size: 8.5, dim: true
            });
            CELLS.forEach(function (C, i) {
                var hit = step.cell === i;
                var val = (i === 5 && step.wrote) ? '10' : C.val;
                var cy = cellY(k, i);
                k.cell(svg, {
                    x: TABLE_X, y: cy, w: cw, h: h, r: 4, tone: C.tone, state: hit ? 'now' : 'done'
                });
                k.text(svg, {
                    x: TABLE_X + pad, y: cy + h / 2, text: C.addr, size: 8,
                    anchor: 'start', bold: true, dim: !hit
                });
                var memoryText = k.text(svg, {
                    x: TABLE_X + cw - pad, y: cy + h / 2, text: val, size: 8, anchor: 'end',
                    bold: hit
                });
                if (hit) k.mark(memoryText, 'label');
            });
            k.line(svg, {
                x1: TABLE_X, y1: cellY(k, 3) - 2, x2: TABLE_X + cw, y2: cellY(k, 3) - 2,
                w: 1, dash: '3 4', op: 0.5
            });

            if (step.lane) {
                var L2 = LANES.filter(function (L) {
                    return L.key === step.lane;
                })[0];
                var p = k.ez(k.seg(t, 0.08, 0.92));
                var inset = (k.textW(step.chip, 9) + k.textW('가', 9)) / 2;
                var from = step.toMem ? BUS_L + inset : BUS_R - inset;
                var x = k.lerp(from, -from, p);
                chip(svg, k, x, L2.y - 14, step.chip, L2.tone);
                if (p > 0.96) {
                    k.fx(svg, {
                        cx: step.toMem ? BUS_R : BUS_L, cy: L2.y, r: 12, kind: 'pop', tone: L2.tone
                    });
                }
            }

            if (step.split) {
                var op2 = k.ez(k.seg(t, 0.2, 0.9));
                var caches = k.el('g', { opacity: op2 });
                k.line(caches, { x1: -135, y1: -62, x2: -135, y2: -36, tone: 'accent', w: 2 });
                chip(caches, k, -178, -112, '명령어 캐시', 'warn');
                chip(caches, k, -178, -72, '데이터 캐시', 'ok');
                svg.appendChild(caches);
            }
        }
    });
})();