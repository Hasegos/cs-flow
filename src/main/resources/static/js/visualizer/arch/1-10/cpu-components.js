/**
 * CPU 구성 요소 — 2.5D 시각화
 *
 * 레지스터 다섯 칸과 ALU · CU 를 등각 블록으로 깔고, 명령어 하나가 부품 사이를 옮겨 다닌다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        {
            key: 'PC', name: 'PC', tone: 'accent', icon: 'chip', cx: -285, cy: -150, hw: 46, hh: 26,
            body: 30
        },
        {
            key: 'MAR', name: 'MAR', tone: 'accent', icon: 'chip', cx: -10, cy: -150, hw: 46,
            hh: 26, body: 30
        },
        {
            key: 'IR', name: 'IR', tone: 'accent', icon: 'chip', cx: -285, cy: 0, hw: 46, hh: 26,
            body: 30
        },
        {
            key: 'MDR', name: 'MDR', tone: 'accent', icon: 'chip', cx: -10, cy: 0, hw: 46, hh: 26,
            body: 30
        },
        {
            key: 'CU', name: 'CU', tone: 'warn', icon: 'bolt', cx: -285, cy: 164, hw: 46, hh: 26,
            body: 30
        },
        {
            key: 'ALU', name: 'ALU', tone: 'ok', icon: 'bolt', cx: -10, cy: 164, hw: 46, hh: 26,
            body: 30
        },
        {
            key: 'ACC', name: 'ACC', tone: 'accent', icon: 'chip', cx: 250, cy: 164, hw: 46, hh: 26,
            body: 30
        },
        {
            key: 'MEM', name: '메모리', tone: 'calm', icon: 'stack', cx: 335, cy: -75, hw: 58, hh: 30,
            body: 36
        }
    ];

    var AT = {};

    NODES.forEach(function (n) {
        AT[n.key] = n;
    });

    var PATHS = [
        ['PC', 'MAR'],
        ['MAR', 'MEM'],
        ['MEM', 'MDR'],
        ['MDR', 'IR'],
        ['IR', 'CU'],
        ['MDR', 'ALU'],
        ['ALU', 'ACC']
    ];

    var RAIL = [
        [-340, 179],
        [-365, 179],
        [-365, -210],
        [-10, -210],
        [-10, -182]
    ];

    var GOALS = [
        'ALU · CU · 레지스터가 각각 맡은 일',
        'PC · MAR · MDR · IR 이 명령어를 옮기는 순서',
        'CU 가 제어 신호로 다른 부품을 움직이는 방식',
        'ALU 와 ACC 가 연산 결과를 주고받는 방식'
    ];

    var STEPS = [
        {
            key: 'parts', name: '구성', kind: '원리', goal: 0,
            title: 'CPU 는 세 부분으로 나뉩니다',
            body: 'ALU 는 계산하고, CU 는 명령어를 해석해 제어 신호를 보내고, 레지스터는 값을 붙잡아 둡니다. '
                + '셋이 함께 있어야 명령어 하나가 처리됩니다.',
            regs: { PC: '0x04', IR: '—', MAR: '—', MDR: '—', ACC: '5' },
            hud: [
                ['지금 움직이는 곳', '시작 전', ''],
                ['단계', '—', ''],
                ['ACC', '5', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: 'ALU 가 곧 CPU 는 아닙니다. 무엇을 계산할지 정하는 것은 CU 입니다.'
            },
            value: 5
        },
        {
            key: 'pc', name: 'PC', kind: '원리', goal: 1,
            title: 'PC 가 다음 주소를 내놓습니다',
            body: 'PC 는 다음에 실행할 명령어의 주소 <code>0x04</code> 를 담고 있습니다. 이 값이 MAR 로 넘어갑니다.',
            hot: ['PC', 'MAR'], flow: ['PC', 'MAR'], chip: '0x04',
            regs: { PC: '0x04', IR: '—', MAR: '0x04', MDR: '—', ACC: '5' },
            hud: [
                ['지금 움직이는 곳', 'PC → MAR', 'good'],
                ['단계', '인출', ''],
                ['ACC', '5', '']
            ],
            deltas: [
                ['~', 'MAR: — → 0x04']
            ],
            value: 5
        },
        {
            key: 'mar', name: 'MAR', kind: '원리', goal: 1,
            title: 'MAR 이 주소를 메모리에 건넵니다',
            body: 'MAR 은 메모리에 접근할 주소를 담는 칸입니다. 주소 버스로 이어져 있어, 여기에 값이 놓이면 '
                + '메모리가 그 칸을 고릅니다.',
            hot: ['MAR', 'MEM'], flow: ['MAR', 'MEM'], chip: '0x04',
            regs: { PC: '0x04', IR: '—', MAR: '0x04', MDR: '—', ACC: '5' },
            mem: '0x04 : ADD 0x10',
            hud: [
                ['지금 움직이는 곳', 'MAR → 메모리', 'good'],
                ['단계', '인출', ''],
                ['ACC', '5', '']
            ],
            deltas: [
                ['+', '메모리가 0x04 칸을 고릅니다']
            ],
            value: 5
        },
        {
            key: 'mdr', name: 'MDR', kind: '원리', goal: 1,
            title: '읽어 온 값은 MDR 에 담깁니다',
            body: '메모리 <code>0x04</code> 칸의 <code>ADD 0x10</code> 이 데이터 버스를 타고 MDR 에 들어옵니다. '
                + '메모리와 주고받는 값은 모두 이 칸을 거칩니다.',
            hot: ['MEM', 'MDR'], flow: ['MEM', 'MDR'], chip: 'ADD 0x10',
            regs: { PC: '0x04', IR: '—', MAR: '0x04', MDR: 'ADD 0x10', ACC: '5' },
            mem: '0x04 : ADD 0x10',
            hud: [
                ['지금 움직이는 곳', '메모리 → MDR', 'good'],
                ['단계', '인출', ''],
                ['ACC', '5', '']
            ],
            deltas: [
                ['~', 'MDR: — → ADD 0x10']
            ],
            value: 5
        },
        {
            key: 'ir', name: 'IR', kind: '원리', goal: 2,
            title: 'IR 에 담고 CU 가 해석합니다',
            body: '명령어는 IR 로 옮겨 가고, CU 가 연산 코드 <code>ADD</code> 와 피연산자 주소 <code>0x10</code> 을 '
                + '가릅니다. PC 는 이미 다음 주소를 가리킵니다.',
            hot: ['MDR', 'IR', 'CU'], flow: ['MDR', 'IR'], chip: 'ADD 0x10',
            regs: { PC: '0x05', IR: 'ADD 0x10', MAR: '0x04', MDR: 'ADD 0x10', ACC: '5' },
            mem: '0x04 : ADD 0x10',
            hud: [
                ['지금 움직이는 곳', 'MDR → IR → CU', 'good'],
                ['단계', '해독', ''],
                ['ACC', '5', '']
            ],
            deltas: [
                ['~', 'IR: — → ADD 0x10'],
                ['~', 'PC: 0x04 → 0x05']
            ],
            value: 5
        },
        {
            key: 'operand', name: '피연산자', kind: '원리', goal: 2,
            title: 'CU 가 피연산자 주소를 보냅니다',
            body: 'CU 가 제어 신호로 MAR 에 <code>0x10</code> 을 싣고, 메모리는 그 칸의 값 <code>3</code> 을 '
                + 'MDR 로 돌려줍니다. CU 는 계산하지 않고 다른 부품을 움직이기만 합니다.',
            hot: ['CU', 'MAR', 'MEM', 'MDR'], flow: ['CU', 'MAR'], chip: '0x10',
            regs: { PC: '0x05', IR: 'ADD 0x10', MAR: '0x10', MDR: '3', ACC: '5' },
            mem: '0x10 : 3',
            hud: [
                ['지금 움직이는 곳', 'CU → MAR → 메모리', 'warn'],
                ['단계', '실행', ''],
                ['ACC', '5', '']
            ],
            deltas: [
                ['~', 'MAR: 0x04 → 0x10'],
                ['~', 'MDR: ADD 0x10 → 3']
            ],
            value: 5
        },
        {
            key: 'alu', name: 'ALU', kind: '정리', goal: 3,
            title: 'ALU 가 더하고 ACC 에 담습니다',
            body: 'ALU 가 ACC 의 <code>5</code> 와 MDR 의 <code>3</code> 을 더해 <code>8</code> 을 만들고, '
                + '결과는 ACC 에 들어갑니다. 결과의 성질(0 인가, 음수인가)은 상태 레지스터의 플래그에 따로 적힙니다.',
            hot: ['MDR', 'ALU', 'ACC'], flow: ['ALU', 'ACC'], chip: '8',
            regs: { PC: '0x05', IR: 'ADD 0x10', MAR: '0x10', MDR: '3', ACC: '8' },
            mem: '0x10 : 3',
            hud: [
                ['지금 움직이는 곳', 'ALU → ACC', 'good'],
                ['단계', '실행', ''],
                ['ACC', '8', 'good']
            ],
            deltas: [
                ['~', 'ACC: 5 → 8'],
                ['+', '플래그에 결과의 성질이 남습니다']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '레지스터는 명령어가 이름으로 직접 지정하는 저장 공간입니다. 캐시는 하드웨어가 '
                    + '알아서 관리해 프로그램에 드러나지 않습니다.'
            },
            value: 8
        }
    ];

    /**
     * 블록 테두리 바로 밖의 접점. 좌우면 옆면 가운데, 아래면 앞면 밑, 위면 윗면 꼭지점에 꽂는다.
     *
     * @param n 블록
     * @param dx 가려는 방향의 가로 성분
     * @param dy 가려는 방향의 세로 성분
     * @returns 접점 { x, y }
     */
    function port(n, dx, dy) {
        if (Math.abs(dx) > Math.abs(dy) * 1.4) {
            return { x: n.cx + (dx > 0 ? n.hw + 4 : -n.hw - 4), y: n.cy + n.body / 2 };
        }
        if (dy > 0) return { x: n.cx, y: n.cy + n.hh + n.body + 4 };
        return { x: n.cx, y: n.cy - n.hh - 4 };
    }

    /**
     * 두 부품을 잇는 선의 양 끝.
     *
     * @param a 한쪽 부품
     * @param b 다른 쪽 부품
     * @returns { a, b } 각 부품 쪽 접점
     */
    function seam(a, b) {
        var dx = b.cx - a.cx, dy = b.cy - a.cy;
        return { a: port(a, dx, dy), b: port(b, -dx, -dy) };
    }

    /**
     * 꺾인 길 위에서 0~1 지점의 좌표.
     *
     * @param pts 꺾이는 점 목록 [[x, y], …]
     * @param p 길 전체에서의 비율 0~1
     * @returns 그 자리의 점 { x, y }
     */
    function along(pts, p) {
        var total = 0, i, d, len;
        for (i = 1; i < pts.length; i++) {
            total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        }
        d = p * total;
        for (i = 1; i < pts.length; i++) {
            len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
            if (d <= len || i === pts.length - 1) {
                var q = len > 0 ? Math.min(1, d / len) : 1;
                return {
                    x: pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * q,
                    y: pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * q
                };
            }
            d -= len;
        }
        return { x: pts[pts.length - 1][0], y: pts[pts.length - 1][1] };
    }

    /**
     * 길을 타고 가는 값. 둥근 칸 안에 짧은 값만 넣는다.
     *
     * @param svg 그릴 부모 요소
     * @param k 그리기 도구 묶음(kit)
     * @param x 가운데 x
     * @param y 가운데 y
     * @param label 칸 안의 글
     * @param tone 톤
     */
    function chip(svg, k, x, y, label, tone) {
        var h = k.textW('가', 9) * 1.9;
        var w = k.textW(label, 9) + h * 0.9;
        k.cell(svg, { x: x - w / 2, y: y - h / 2, w: w, h: h, r: h / 2, tone: tone, state: 'now' });
        k.text(svg, { x: x, y: y, text: label, size: 9, bold: true });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'CPU 구성 요소',
        pad: 16,
        aspect: 1.6,
        goals: GOALS,
        steps: STEPS,
        countIndex: 2,
        countUnit: '',
        legend: [
            { tone: 'accent', text: '레지스터' },
            { tone: 'ok', text: 'ALU — 계산' },
            { tone: 'warn', text: 'CU — 해석과 제어' },
            { tone: 'calm', text: '메모리' }
        ],

        /**
         * 레지스터 · ALU · CU · 메모리 블록과 그 사이의 연결을 그린다.
         * 단계의 경로를 따라 명령어 값이 부품 사이를 옮겨 가고, 도착하면 효과를 낸다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var idle = !step.hot;
            var flowKey = step.flow ? step.flow.join('>') : '';
            var railOn = flowKey === 'CU>MAR';

            for (var r = 1; r < RAIL.length; r++) {
                k.link(svg, {
                    x1: RAIL[r - 1][0], y1: RAIL[r - 1][1], x2: RAIL[r][0], y2: RAIL[r][1],
                    tone: railOn ? 'warn' : 'calm',
                    w: railOn ? 2.6 : 1.6, op: railOn ? 0.9 : 0.26,
                    dash: railOn ? null : '6 6',
                    arrow: r === RAIL.length - 1 && railOn ? 'end' : 'none', head: 8
                });
            }
            k.text(svg, {
                x: -316, y: -248, text: '제어 신호', size: 8.5,
                tone: railOn ? 'warn' : null, dim: !railOn
            });

            PATHS.forEach(function (pair) {
                var e = seam(AT[pair[0]], AT[pair[1]]);
                var on = flowKey === pair.join('>');
                k.link(svg, {
                    x1: e.a.x, y1: e.a.y, x2: e.b.x, y2: e.b.y,
                    tone: on ? 'accent' : 'calm',
                    w: on ? 2.8 : 1.8, op: on ? 0.92 : 0.28,
                    dash: on ? null : '6 6', arrow: on ? 'end' : 'none', head: 9
                });
            });

            NODES.forEach(function (n) {
                var on = !idle && step.hot.indexOf(n.key) >= 0;
                var was = prev && prev.hot && prev.hot.indexOf(n.key) >= 0;
                var rise = on ? 8 * k.back(k.seg(t, 0.15, 0.85))
                    : (was ? 8 * (1 - k.ez(k.seg(t, 0, 0.5))) : 0);
                k.box(svg, {
                    cx: n.cx, cy: n.cy, hw: n.hw, hh: n.hh, body: n.body,
                    tone: n.tone, state: on ? 'now' : 'idle', rise: rise
                });
                var lit = idle || on;
                var y = n.cy - rise;
                k.icon(svg, {
                    x: n.cx, y: y - k.u(17), kind: n.icon, size: 11, op: lit ? 0.85 : 0.3
                });
                k.text(svg, {
                    x: n.cx, y: y + k.u(13), text: n.name, size: 10.5, bold: true, dim: !lit
                });
                var note = n.key === 'MEM' ? (step.mem || '주소로 찾는 저장 공간') : step.regs[n.key];
                if (note) {
                    k.text(svg, {
                        x: n.cx, y: n.cy + n.hh + n.body + 32,
                        text: note, size: 8.5, bold: lit, dim: !lit, plate: true, wrap: 190
                    });
                }
            });

            if (!step.flow) return;

            var p = k.ez(k.seg(t, 0.08, 0.92));
            var half = (railOn ? 0.75 : (flowKey === 'MEM>MDR' ? 0.66 : 0.5)) * p;
            var at = railOn
                ? along(RAIL, half)
                : (function () {
                    var e = seam(AT[step.flow[0]], AT[step.flow[1]]);
                    return { x: k.lerp(e.a.x, e.b.x, half), y: k.lerp(e.a.y, e.b.y, half) };
                })();
            chip(svg, k, at.x, at.y, step.chip, railOn ? 'warn' : 'accent');

            if (p > 0.96) {
                var dst = AT[step.flow[1]];
                k.fx(svg, { cx: dst.cx, cy: dst.cy, r: 16, kind: 'pop', tone: 'ok' });
            }
        }
    });
})();