/**
 * GPU 구조 — 2.5D 시각화
 *
 * 같은 일을 CPU 와 GPU 에 각각 맡겨 본다. 코어 수와 몇 번 돌아야 끝나는지를
 * 나란히 놓으면 두 설계가 무엇을 노렸는지가 드러난다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var ELEMS = 32;
    var CPU_CORES = 4;
    var GPU_CORES = 32;
    var CPU = { cx: -185, cy: -95, hw: 86, hh: 27, body: 34 };
    var GPU = { cx: 185, cy: -95, hw: 86, hh: 27, body: 34 };

    var GOALS = [
        'CPU 코어와 GPU 코어가 어떻게 다르게 생겼는지',
        '같은 일을 맡겼을 때 몇 번 만에 끝나는지',
        'GPU 가 빨라지는 조건이 무엇인지',
        '지연과 처리량 중 무엇을 노린 설계인지'
    ];

    var STEPS = [
        {
            key: 'work', name: '할 일', kind: '원리', goal: 0,
            title: '원소 32 개를 더합니다',
            body: '길이 <code>32</code> 인 배열 둘을 원소끼리 더합니다. 원소마다 하는 일은 같고 서로 영향을 주지 않습니다. '
                + '이런 일을 어떻게 나눠 하느냐가 CPU 와 GPU 의 갈림길입니다.',
            cpu: false, gpu: false,
            hud: [
                ['맡길 일', '원소 32 개', ''],
                ['필요한 횟수', '0 번', ''],
                ['코어 수', '—', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '원소끼리 독립이라 순서가 없습니다. 몇 개든 동시에 해도 됩니다.'
            },
            value: 0
        },
        {
            key: 'cpu', name: 'CPU', kind: '원리', goal: 1,
            title: 'CPU — 크고 영리한 코어 몇 개',
            body: '코어 <code>4</code> 개가 한 번에 4 개씩 맡으면 <code>8</code> 번 돌아야 끝납니다. '
                + '대신 코어마다 큰 캐시와 복잡한 제어 장치가 있어 한 코어가 빠르고 영리합니다.',
            cpu: true, gpu: false,
            hud: [
                ['맡길 일', '원소 32 개', ''],
                ['필요한 횟수', '8 번', 'warn'],
                ['코어 수', '4 개', '']
            ],
            deltas: [
                ['+', '코어 하나가 빠르고 똑똑하다'],
                ['-', '한 번에 4 개씩 — 8 번 반복']
            ],
            value: 8
        },
        {
            key: 'gpu', name: 'GPU', kind: '원리', goal: 1,
            title: 'GPU — 단순한 코어 아주 많이',
            body: '코어 <code>32</code> 개가 한 번에 32 개를 맡으면 <code>1</code> 번에 끝납니다. '
                + '코어마다 제어 장치와 캐시를 줄이고 그 자리에 연산 장치를 더 넣은 구조입니다.',
            cpu: true, gpu: true,
            hud: [
                ['맡길 일', '원소 32 개', ''],
                ['필요한 횟수', '1 번', 'good'],
                ['코어 수', '32 개', 'good']
            ],
            deltas: [
                ['~', '필요한 횟수: 8 → 1'],
                ['+', '같은 일을 한 번에 몰아 끝냄'],
                ['-', '코어 하나의 속도는 CPU 가 빠를 수 있다']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '같은 칩 면적에 큰 코어 몇 개를 넣을지, 작은 코어 수천 개를 넣을지의 선택입니다.'
            },
            value: 1
        },
        {
            key: 'limit', name: '조건', kind: '함정', goal: 2,
            title: '이득은 조건이 맞을 때만',
            body: '원소가 몇 개뿐이면 GPU 코어 대부분이 놉니다. 앞 결과를 써야 하는 일이라면 동시에 할 수도 없습니다. '
                + '한 가지 일을 빨리 끝내는 것만 보면 코어 하나가 빠른 CPU 가 유리합니다.',
            cpu: true, gpu: true, few: true,
            hud: [
                ['맡길 일', '원소 4 개', 'bad'],
                ['필요한 횟수', '1 번', ''],
                ['코어 수', '32 개 중 4 개만 일함', 'bad']
            ],
            deltas: [
                ['-', '원소가 적으면 코어 28 개가 논다'],
                ['-', '앞 결과에 기대면 나눌 수 없다']
            ],
            value: 1
        },
        {
            key: 'tradeoff', name: '정리', kind: '트레이드오프', goal: 3,
            title: '지연이냐 처리량이냐',
            body: 'CPU 는 한 작업을 빨리 끝내는 쪽(지연), GPU 는 많은 작업을 한꺼번에 흘려보내는 쪽(처리량)에 맞춘 설계입니다. '
                + '어느 쪽이 낫다기보다 <strong>알맞은 일이 다릅니다</strong>.',
            cpu: true, gpu: true,
            hud: [
                ['맡길 일', '원소 32 개', ''],
                ['필요한 횟수', '1 번', 'good'],
                ['코어 수', '32 개', 'good']
            ],
            deltas: [
                ['+', 'CPU — 복잡하고 순서 있는 일'],
                ['+', 'GPU — 단순하고 양 많은 일']
            ],
            value: 1
        }
    ];

    /**
     * 코어 칸을 격자로 그린다.
     *
     * @param k 그리기 도구 묶음(kit)
     * @param svg 그릴 부모 요소
     * @param cx 격자 가운데 x
     * @param cy 격자 가운데 y
     * @param n 칸 수
     * @param cols 한 줄의 칸 수
     * @param size 칸 한 변(화면 px)
     * @param tone 톤
     * @param busy 밝힐 칸 수(앞에서부터)
     * @returns 격자 높이
     */
    function grid(k, svg, cx, cy, n, cols, size, tone, busy) {
        var gap = k.u(4), w = k.u(size);
        var rows = Math.ceil(n / cols);
        var gw = cols * w + (cols - 1) * gap;
        var gh = rows * w + (rows - 1) * gap;
        for (var i = 0; i < n; i++) {
            var r = Math.floor(i / cols), c = i % cols;
            k.cell(svg, {
                x: cx - gw / 2 + c * (w + gap), y: cy - gh / 2 + r * (w + gap),
                w: w, h: w, r: 2.5, tone: busy && i >= busy ? 'calm' : tone,
                state: i < busy ? 'now' : 'idle'
            });
        }
        return gh;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'GPU 구조',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        countIndex: 1,
        countUnit: '번',
        legend: [
            { tone: 'accent', text: 'CPU — 크고 영리한 코어' },
            { tone: 'ok', text: 'GPU — 단순하고 많은 코어' },
            { tone: 'calm', text: '쉬고 있는 코어' }
        ],

        /**
         * 같은 합산 작업을 CPU 와 GPU 코어 격자에 나눠 그리고, 일하는 코어 수와 끝나는 데 걸리는 횟수를 보인다.
         * 원소가 적은 단계에서는 놀게 되는 GPU 코어에 효과를 낸다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var elems = step.few ? 4 : ELEMS;

            var ew = k.u(13), egap = k.u(3);
            var total = ELEMS * ew + (ELEMS - 1) * egap;
            for (var i = 0; i < ELEMS; i++) {
                k.cell(svg, {
                    x: -total / 2 + i * (ew + egap), y: -230, w: ew, h: k.u(20), r: 2.5,
                    tone: 'warn', state: i < elems ? 'now' : 'idle'
                });
            }
            var taskText = k.text(svg, {
                x: 0, y: -230 - k.u(20),
                text: '할 일 — 원소 ' + elems + ' 개를 더한다', size: 10.5, bold: true
            });
            if (prev && (prev.few ? 4 : ELEMS) !== elems) k.mark(taskText, 'label');

            [
                [CPU, 'CPU', 'accent', CPU_CORES, 4, 26, step.cpu],
                [GPU, 'GPU', 'ok', GPU_CORES, 8, 13, step.gpu]
            ].forEach(function (one) {
                var b = one[0], name = one[1], tone = one[2];
                var cores = one[3], cols = one[4], size = one[5], on = one[6];
                var busy = on ? Math.min(cores, elems) : 0;

                k.box(svg, {
                    cx: b.cx, cy: b.cy, hw: b.hw, hh: b.hh, body: b.body,
                    tone: tone, state: on ? 'now' : 'idle'
                });
                k.icon(svg, {
                    x: b.cx, y: b.cy - k.u(12), kind: 'chip', size: 13, op: on ? 0.85 : 0.35
                });
                k.text(svg, {
                    x: b.cx, y: b.cy + k.u(11), text: name, size: 11, bold: true, dim: !on
                });

                var gy = b.cy + b.hh + b.body + k.u(50);
                var gh = grid(k, svg, b.cx, gy, cores, cols, size, tone, busy);
                var lines = ['코어 ' + cores + ' 개'].concat(on ? [busy + ' 개가 일하는 중'] : []);
                lines.forEach(function (line, li) {
                    k.text(svg, {
                        x: b.cx, y: gy + gh / 2 + k.u(20 + li * 22), text: line,
                        size: 8.5, dim: !on, plate: true
                    });
                });

                if (on) {
                    var rounds = Math.ceil(elems / cores);
                    k.mark(k.text(svg, {
                        x: b.cx, y: gy + gh / 2 + k.u(68),
                        text: rounds + ' 번에 끝남', size: 11, bold: true,
                        tone: rounds === 1 ? 'ok' : 'warn', plate: true
                    }), 'label');
                }

                if (on) {
                    k.link(svg, {
                        x1: b.cx * 0.42, y1: -230 + k.u(24),
                        x2: b.cx, y2: b.cy - b.hh - k.u(6),
                        arrow: 'end', head: 8, tone: tone, w: 2.4, op: 0.7
                    });
                }
            });

            if (step.few) {
                k.fx(svg, { cx: GPU.cx, cy: GPU.cy + GPU.hh + GPU.body + k.u(50), r: 46,
                    kind: 'burst', tone: 'bad' });
            }
        }
    });
})();