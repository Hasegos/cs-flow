/**
 * 파이프라이닝 — 2.5D 시각화
 *
 * 다섯 칸(IF ID EX MEM WB)을 등각 계단으로 깔고, 명령어 네 개가 한 클럭에 한 칸씩 옮겨 간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var ISO = window.CsFlow.viz25.project.iso;

    var STAGES = [
        { id: 'IF',  ko: '명령어 읽기' },
        { id: 'ID',  ko: '해석' },
        { id: 'EX',  ko: '연산' },
        { id: 'MEM', ko: '메모리 접근' },
        { id: 'WB',  ko: '레지스터 저장' }
    ];

    var OPS = ['LOAD R1', 'ADD R2', 'STORE R2', 'SUB R3'];
    var DONE = STAGES.length;
    var TAG_R = 17, TAG_UP = 34;

    var GOALS = [
        '명령어 하나를 다섯 칸으로 쪼개는 이유',
        '칸을 겹쳐 쓰면 클럭이 얼마나 줄어드는지',
        '처리량은 늘지만 명령어 하나의 시간은 그대로인 것',
        '해저드가 생기면 파이프라인이 멈추는 것'
    ];

    var STEPS = [
        {
            key: 'seq', name: '순차', kind: '원리', goal: 0,
            title: '파이프라인이 없으면',
            body: '명령어 하나를 다섯 칸에서 끝낸 뒤에야 다음 명령어를 시작합니다. 한 번에 칸 하나만 돌아가고 '
                + '나머지 네 칸은 놀고 있어서, 명령어 네 개에 <code>4 × 5 = 20</code>클럭이 듭니다.',
            slots: [2, -1, -1, -1],
            note: { text: '놀고 있음', at: [0, 1, 3, 4] },
            hud: [
                ['클럭', '20 필요', 'bad'],
                ['같은 클럭에 처리 중', '1 개', ''],
                ['끝난 명령어', '0 개', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '놀고 있는 네 칸을 다른 명령어가 채우게 만드는 것이 파이프라이닝입니다.'
            },
            value: 0, wide: true
        },
        {
            key: 'clk1', name: '클럭 1', kind: '원리', goal: 0,
            title: '첫 명령어가 들어옵니다',
            body: 'I1(LOAD R1)이 IF 칸에 들어가 명령어를 읽습니다. 다음 클럭에 I1 이 ID 로 넘어가면 '
                + '비는 IF 칸을 I2 가 곧바로 채웁니다.',
            slots: [0, -1, -1, -1],
            hud: [
                ['클럭', '1 / 8', ''],
                ['같은 클럭에 처리 중', '1 개', ''],
                ['끝난 명령어', '0 개', '']
            ],
            deltas: [
                ['~', 'I1: 대기 → IF']
            ],
            value: 0, focus: '-260 -190 340 250'
        },
        {
            key: 'clk3', name: '클럭 3', kind: '원리', goal: 1,
            title: '세 개가 같은 클럭에',
            body: 'I1 은 EX, I2 는 ID, I3 는 IF 에 있습니다. 서로 다른 칸을 쓰니 세 명령어가 한 클럭에 '
                + '함께 처리됩니다. 파이프라인이 채워지는 중입니다.',
            slots: [2, 1, 0, -1],
            hud: [
                ['클럭', '3 / 8', ''],
                ['같은 클럭에 처리 중', '3 개', 'good'],
                ['끝난 명령어', '0 개', '']
            ],
            deltas: [
                ['~', 'I1: ID → EX'],
                ['+', '같은 클럭에 처리 중: 1 → 3 개']
            ],
            value: 0
        },
        {
            key: 'clk4', name: '클럭 4', kind: '원리', goal: 1,
            title: '칸이 꽉 찼습니다',
            body: '명령어 네 개가 네 칸에 흩어져 모두 돌아갑니다. 파이프라인이 가장 잘 돌아가는 모습입니다.',
            slots: [3, 2, 1, 0],
            hud: [
                ['클럭', '4 / 8', ''],
                ['같은 클럭에 처리 중', '4 개', 'good'],
                ['끝난 명령어', '0 개', '']
            ],
            deltas: [
                ['~', 'I1: EX → MEM'],
                ['+', '같은 클럭에 처리 중: 3 → 4 개']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '칸이 k개이고 명령어가 N개면 <code>N + k − 1</code>클럭이 듭니다. 5칸에 4개는 8클럭입니다.'
            },
            value: 0
        },
        {
            key: 'clk5', name: '클럭 5', kind: '트레이드오프', goal: 2,
            title: '첫 결과가 나옵니다',
            body: 'I1 이 마지막 칸 WB 에 닿았습니다. 이번 클럭이 끝나면 빠져나가고, 이후로는 매 클럭 하나씩 끝납니다. '
                + '다만 I1 한 개만 보면 여전히 5클럭이 걸렸습니다.',
            slots: [4, 3, 2, 1],
            hud: [
                ['클럭', '5 / 8', ''],
                ['같은 클럭에 처리 중', '4 개', 'good'],
                ['끝난 명령어', '0 개', '']
            ],
            deltas: [
                ['~', 'I1: MEM → WB'],
                ['+', '이후로는 매 클럭 하나씩 완료']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '파이프라이닝은 명령어 하나의 실행 시간(지연시간)을 줄이지 않습니다. '
                    + '단위 시간에 끝나는 개수(처리량)를 늘립니다.'
            },
            value: 0
        },
        {
            key: 'clk8', name: '클럭 8', kind: '원리', goal: 2,
            title: '8클럭에 네 개',
            body: 'I4 까지 WB 에 닿았습니다. 순차 실행이면 20클럭이 드는 일을 8클럭에 끝냈습니다. '
                + '명령어 수가 늘수록 이 차이는 칸 수인 5배에 가까워집니다.',
            slots: [DONE, DONE, DONE, 4],
            hud: [
                ['클럭', '8 / 8', 'good'],
                ['같은 클럭에 처리 중', '1 개', ''],
                ['끝난 명령어', '3 개', 'good']
            ],
            deltas: [
                ['~', '끝난 명령어: 0 → 3 개'],
                ['+', '20클럭 → 8클럭']
            ],
            value: 3
        },
        {
            key: 'hazard', name: '해저드', kind: '함정', goal: 3,
            title: '멈춰야 할 때',
            body: 'I2(ADD R2, R1)는 I1(LOAD R1)이 읽어 올 R1 이 필요합니다. 값이 준비되기 전에는 ID 에서 더 나갈 수 없어 '
                + '뒤따르던 I3 까지 멈추고, EX 칸은 빈 채로 한 클럭을 지나갑니다.',
            slots: [3, 1, 0, -1], stall: [1, 2], note: { text: '버블', at: [2] },
            hud: [
                ['클럭', '4 / 8', ''],
                ['멈춘 명령어', '2 개', 'bad'],
                ['끝난 명령어', '0 개', '']
            ],
            deltas: [
                ['-', 'I2 · I3: ID · IF 에서 멈춤'],
                ['-', 'EX: 빈 칸(버블)']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '이렇게 멈추는 것을 스톨, 빈 칸을 버블이라 합니다. 아직 WB 를 거치지 않은 결과를 '
                    + 'EX 로 바로 넘기는 포워딩으로 많이 줄이지만, LOAD 바로 다음에 그 값을 쓰면 한 클럭은 기다려야 합니다.'
            },
            value: 0
        }
    ];

    /**
     * 칸 i 의 중심과 크기. 가로 간격 104 는 이름표 폭(블록 폭 84)보다 넉넉해 이웃 글자와 겹치지 않는다.
     *
     * @param i 칸 번호
     * @returns 블록 자리 { cx, cy, hw, hh, body }
     */
    function layout(i) {
        var p = ISO(i, 0, 0, 104);
        return { cx: -208 + p.x, cy: -104 + p.y, hw: 42, hh: 21, body: 30 };
    }

    /**
     * 칸 i 에서 길이 드나드는 자리.
     *
     * @param i 칸 번호
     * @param dir -1 은 들어오는 쪽(왼쪽 위), 1 은 나가는 쪽(오른쪽 아래)
     * @returns 점 { x, y }
     */
    function port(i, dir) {
        var g = layout(i);
        return { x: g.cx + g.hw * 0.62 * dir, y: g.cy + g.hh * 0.62 * dir };
    }

    /**
     * 끝난 명령어가 쌓이는 자리. 계단이 가던 방향으로 이어 붙인다.
     *
     * @param k 그리기 도구 묶음(kit)
     * @param i 명령어 번호
     * @returns 점 { x, y }
     */
    function exitAt(k, i) {
        return { x: 304, y: 70 + i * 46 };
    }

    /**
     * 명령어 꼬리표가 떠 있는 자리.
     *
     * @param k 그리기 도구 묶음(kit)
     * @param stage 칸 번호. -1 은 들어오기 전, 5(DONE) 는 빠져나간 뒤
     * @param i 명령어 번호. 빠져나간 뒤의 줄 순서로 쓴다
     * @returns 점 { x, y }
     */
    function tagAt(k, stage, i) {
        if (stage < 0) {
            var a = layout(0);
            return { x: a.cx - 104, y: a.cy - a.hh - TAG_UP };
        }
        if (stage >= DONE) return exitAt(k, i);
        var g = layout(stage);
        return { x: g.cx, y: g.cy - g.hh - TAG_UP };
    }

    /**
     * 칸 i 에 든 명령어 번호. 칸 하나에는 명령어 하나만 들어간다.
     *
     * @param step 지금 단계
     * @param i 칸 번호
     * @returns 명령어 번호. 비었으면 -1
     */
    function holder(step, i) {
        return step.slots.indexOf(i);
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '파이프라이닝',
        pad: 16,
        aspect: 1.66,
        goals: GOALS,
        steps: STEPS,
        countIndex: 2,
        countUnit: '개',
        legend: [
            { tone: 'accent', text: '명령어가 든 칸' },
            { tone: 'calm', text: '빈 칸' },
            { tone: 'bad', text: '멈춘 명령어' },
            { tone: 'ok', text: '끝난 명령어' }
        ],

        /**
         * IF ID EX MEM WB 다섯 칸에 명령어 I1~I4 가 놓인 자리를 그린다.
         * 단계마다 명령어가 칸을 옮겨 가고, 해저드 단계는 멈춘 명령어와 빈 칸(버블)을 표시한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var ease = k.ez(t);
            var last = STAGES.length - 1;

            for (var li = 0; li < last; li++) {
                var a = port(li, 1), b = port(li + 1, -1);
                k.link(svg, {
                    x1: a.x, y1: a.y, x2: b.x, y2: b.y, tone: 'calm', w: 2, op: 0.5, head: 9
                });
            }
            var out = port(last, 1), ex = exitAt(k, 0);
            k.link(svg, {
                x1: out.x, y1: out.y, x2: ex.x - TAG_R - 3, y2: ex.y - 6,
                tone: 'ok', w: 2, op: 0.5, head: 9, dash: '7 6'
            });
            k.text(svg, { x: 304, y: 22, text: '끝', size: 9.5, bold: true, tone: 'ok' });

            STAGES.forEach(function (S, i) {
                var g = layout(i);
                var who = holder(step, i);
                var stalled = who >= 0 && step.stall && step.stall.indexOf(who) >= 0;
                var busy = who >= 0;
                var rise = busy ? 8 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                k.box(svg, {
                    cx: g.cx, cy: g.cy, hw: g.hw, hh: g.hh, body: g.body,
                    tone: stalled ? 'bad' : (busy ? 'accent' : 'calm'),
                    state: busy ? 'now' : 'idle', rise: rise
                });
                k.text(svg, {
                    x: g.cx, y: g.cy - rise + 1, text: S.id, size: 12.5, bold: true, dim: !busy
                });
                k.text(svg, {
                    x: g.cx, y: g.cy + g.hh + g.body + 27,
                    text: S.ko, size: 8.5, dim: !busy, plate: true, wrap: g.hw * 2
                });
                if (step.note && step.note.at.indexOf(i) >= 0) {
                    k.text(svg, {
                        x: g.cx, y: g.cy - g.hh - 35, text: step.note.text, wrap: 80,
                        size: 9, bold: true, tone: 'bad', op: k.ez(k.seg(t, 0.3, 0.9))
                    });
                }
            });

            OPS.forEach(function (op, i) {
                if (step.slots[i] < 0) return;
                var from = prev && prev.slots[i] >= 0 ? prev.slots[i] : -1;
                var p0 = tagAt(k, from, i), p1 = tagAt(k, step.slots[i], i);
                var p = { x: k.lerp(p0.x, p1.x, ease), y: k.lerp(p0.y, p1.y, ease) };
                var stalled = step.stall && step.stall.indexOf(i) >= 0;
                var done = step.slots[i] >= DONE;
                var tone = stalled ? 'bad' : (done ? 'ok' : 'accent');

                var ring = k.circle(svg, { cx: p.x, cy: p.y, r: TAG_R, tone: tone, w: 2 });
                if (stalled) k.mark(ring, 'wait');
                k.text(svg, { x: p.x, y: p.y, text: 'I' + (i + 1), size: 9.5, bold: true });
                k.text(svg, {
                    x: done ? p.x + TAG_R + 8 : p.x, y: done ? p.y : p.y - TAG_R - 16,
                    anchor: done ? 'start' : 'middle', text: op, size: 8, dim: !stalled,
                    tone: stalled ? 'bad' : null
                });
            });

            var atWb = holder(step, last);
            if (atWb >= 0) {
                var w = tagAt(k, last, atWb);
                k.fx(svg, { cx: w.x, cy: w.y, r: TAG_R + 2, kind: 'pop', tone: 'ok' });
            }
        }
    });
})();