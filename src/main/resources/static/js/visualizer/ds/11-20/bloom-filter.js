/**
 * 블룸 필터 — 2.5D 시각화
 *
 * 비트 16칸을 한 줄 블록으로 놓고, 원소의 해시 위치 세 칸이 켜지고 확인되는 과정을 따라간다.
 * 추가 → 조회(없음 · 거짓 양성) → 삭제 순으로 흘러 삭제가 왜 안 되는지까지 본다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var M = 16, K = 3;
    var X0 = -285, DX = 38;
    var CELL_Y = 60, CELL_HW = 17, CELL_HH = 18, CELL_BODY = 12;
    var BASE_Y = CELL_Y + CELL_HH + CELL_BODY;
    var CHIP_Y = -50, CHIP_HW = 62, CHIP_HH = 20, CHIP_BODY = 20;
    var ALL = ['apple', 'banana', 'cherry'];

    var GOALS = [
        '원소를 넣으면 해시 위치의 칸 세 개가 켜진다는 것',
        '"확실히 없다" 와 "있을 수도 있다" 가 갈리는 기준',
        '다른 원소가 켠 칸과 겹쳐 생기는 거짓 양성',
        '칸을 공유하기 때문에 삭제가 안 되는 이유'
    ];

    var STEPS = [
        {
            key: 'empty', name: '빈 필터', kind: '원리', goal: 0,
            title: '비트 16칸, 해시 함수 3개',
            body: '블룸 필터는 원소가 "있을 수도 있다" 와 "확실히 없다" 만 알려 주는 대신 메모리를 아주 적게 쓰는 확률적 자료구조입니다. '
                + '처음에는 모든 칸이 <code>0</code> 입니다.',
            mode: 'none', pos: [], on: [],
            hud: [
                ['켜진 칸', '0 / 16', ''],
                ['해시 함수', '3 개', ''],
                ['저장한 원소', '0 개', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '원소 자체는 저장하지 않고, 해시가 가리키는 칸만 켜 둡니다.'
            },
            wide: true
        },
        {
            key: 'add-apple', name: 'add apple', kind: '원리', goal: 0,
            title: 'apple 을 추가하면',
            body: '해시 함수 세 개가 apple 의 위치 <code>5, 6, 7</code> 을 가리킵니다. 이 칸들을 1 로 켜면 추가가 끝납니다.',
            mode: 'add', word: 'add("apple")', pos: positions('apple'), on: bitsOf(['apple']),
            res: '칸 5, 6, 7 을 1 로 켬', note: '', resTone: 'accent',
            hud: [
                ['켜진 칸', '3 / 16', ''],
                ['해시 위치', '5 · 6 · 7', ''],
                ['저장한 원소', '1 개', '']
            ],
            deltas: [
                ['+', '칸 5, 6, 7: 0 → 1']
            ]
        },
        {
            key: 'add-banana', name: 'add banana', kind: '원리', goal: 0,
            title: 'banana 는 칸을 나눠 씁니다',
            body: 'banana 의 위치는 <code>6, 7, 8</code> 입니다. 6, 7 은 앞서 apple 이 켜 둔 칸이라 새로 켜지는 것은 8 '
                + '하나뿐입니다. 칸을 서로 공유한다는 점이 뒤에서 문제가 됩니다.',
            mode: 'add', word: 'add("banana")', pos: positions('banana'),
            on: bitsOf(['apple', 'banana']), res: '칸 8 만 새로 켬',
            note: '칸 6, 7 은 apple 이 이미 켜 둔 칸 (공유)', resTone: 'accent',
            hud: [
                ['켜진 칸', '4 / 16', ''],
                ['해시 위치', '6 · 7 · 8', ''],
                ['공유한 칸', '2 개', 'warn']
            ],
            deltas: [
                ['+', '칸 8: 0 → 1'],
                ['~', '칸 6, 7 은 apple 과 공유']
            ]
        },
        {
            key: 'add-cherry', name: 'add cherry', kind: '원리', goal: 0,
            title: 'cherry 는 멀리 흩어집니다',
            body: 'cherry 의 위치는 <code>2, 4, 11</code> 입니다. 세 원소를 넣는 데 비트 16개만 썼고, 켜진 칸은 모두 7개입니다.',
            mode: 'add', word: 'add("cherry")', pos: positions('cherry'), on: bitsOf(ALL),
            res: '칸 2, 4, 11 을 켬', note: '', resTone: 'accent',
            hud: [
                ['켜진 칸', '7 / 16', ''],
                ['해시 위치', '2 · 4 · 11', ''],
                ['저장한 원소', '3 개', '']
            ],
            deltas: [
                ['+', '칸 2, 4, 11: 0 → 1']
            ]
        },
        {
            key: 'query-miss', name: 'query mango', kind: '원리', goal: 1,
            title: '0 이 하나라도 있으면 확실히 없다',
            body: 'mango 의 위치 <code>7, 12, 1</code> 을 확인합니다. 칸 12 와 1 이 0 이므로 추가한 적이 없다고 확신할 수 '
                + '있습니다.',
            mode: 'query', word: 'query("mango")', pos: positions('mango'), on: bitsOf(ALL),
            res: '칸 1, 12 가 0 → 확실히 없음', note: '거짓 음성은 없음', resTone: 'bad',
            hud: [
                ['확인 위치', '7 · 12 · 1', ''],
                ['값', '1 · 0 · 0', 'bad'],
                ['답', '확실히 없음', 'good']
            ],
            deltas: [
                ['+', '0 이 있으면 "확실히 없다" 는 항상 맞음']
            ]
        },
        {
            key: 'query-false', name: '거짓 양성', kind: '함정', goal: 2,
            title: '추가한 적 없는데 있다고 답한다',
            body: 'grape 의 위치 <code>4, 5, 6</code> 은 cherry, apple 이 이미 켠 칸입니다. 모두 1 이어서 "있을 수도 '
                + '있다" 고 답하지만 grape 는 넣은 적이 없습니다. 거짓 양성입니다.',
            mode: 'query', fp: true, word: 'query("grape")', pos: positions('grape'),
            on: bitsOf(ALL), res: '모두 1 → 있을 수도 있음 (실제로는 없음)', note: '다른 원소들이 켠 칸과 우연히 겹침',
            resTone: 'warn',
            hud: [
                ['확인 위치', '4 · 5 · 6', ''],
                ['값', '1 · 1 · 1', 'warn'],
                ['답', '있을 수도 (틀림)', 'bad']
            ],
            deltas: [
                ['-', '실제로는 없는데 "있다" 로 답함']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '"있다" 는 틀릴 수 있어서 진짜 데이터는 따로 확인해야 합니다.'
            }
        },
        {
            key: 'delete', name: '삭제 불가', kind: '함정', goal: 3,
            title: 'apple 을 지우면 banana 가 사라진다',
            body: 'apple 의 칸 <code>5, 6, 7</code> 을 0 으로 끕니다. 그런데 6, 7 은 banana 도 쓰던 칸이라 이제 '
                + 'banana 를 조회하면 "확실히 없다" 가 나옵니다. 넣은 원소인데도 말입니다.',
            mode: 'del', word: 'delete("apple")', pos: positions('apple'),
            on: bitsOf(ALL, positions('apple')), res: 'banana 의 칸 6, 7 도 꺼짐 → 거짓 음성',
            note: '칸을 공유한 원소가 함께 지워짐', resTone: 'bad',
            hud: [
                ['끈 칸', '5 · 6 · 7', 'bad'],
                ['banana 조회', '없음 (틀림)', 'bad'],
                ['켜진 칸', '4 / 16', '']
            ],
            deltas: [
                ['-', '칸 5, 6, 7: 1 → 0'],
                ['-', 'banana 의 흔적이 지워짐']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '삭제가 필요하면 칸마다 카운터를 두는 Counting Bloom filter 를 씁니다.'
            }
        },
        {
            key: 'summary', name: '정리', kind: '트레이드오프', goal: 3,
            title: '메모리를 줄이는 대신 확신을 내줍니다',
            body: '거짓 음성은 없고 거짓 양성만 있습니다. 거짓 양성 확률은 대략 <code>(1 - (1 - 1/m)^(kn))^k</code> 로, '
                + '이 예(m = 16, k = 3, n = 3)에서는 약 <code>8.6%</code> 입니다. 칸 수 m 을 키울수록 확률이 낮아집니다.',
            mode: 'none', pos: [], on: bitsOf(ALL, positions('apple')),
            res: '"없다" 는 항상 맞고, "있다" 는 틀릴 수 있다', note: '칸 수를 키울수록 거짓 양성이 줄어듦', resTone: 'accent',
            hud: [
                ['"없다" 의 정확도', '항상 맞음', 'good'],
                ['"있다" 의 정확도', '틀릴 수 있음', 'warn'],
                ['삭제', '불가', 'bad']
            ],
            deltas: [
                ['+', '원소 3개를 비트 16개로 표현'],
                ['-', '꺼내 볼 수도, 지울 수도 없음']
            ],
            wide: true
        }
    ];

    /**
     * 문자열의 djb2 해시.
     *
     * @param s 문자열
     * @returns 부호 없는 32비트 값
     */
    function djb2(s) {
        var h = 5381;
        for (var i = 0; i < s.length; i++) h = (Math.imul(h, 33) + s.charCodeAt(i)) >>> 0;
        return h;
    }

    /**
     * 문자열의 FNV 해시.
     *
     * @param s 문자열
     * @returns 부호 없는 32비트 값
     */
    function fnv(s) {
        var h = 0x811c9dc5;
        for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
        return h;
    }

    /**
     * 두 해시를 섞어 K 개의 칸 번호를 만든다.
     *
     * @param w 원소
     * @returns 칸 번호 배열
     */
    function positions(w) {
        var a = djb2(w), b = (fnv(w) | 1) >>> 0, out = [];
        for (var i = 0; i < K; i++) out.push((a + i * b) % M);
        return out;
    }

    /**
     * 원소들을 넣었을 때 켜진 칸. minus 의 칸은 끈다.
     *
     * @param words 넣은 원소들
     * @param minus 끌 칸 번호. 없으면 끄지 않는다
     * @returns 켜진 칸 번호 배열 (오름차순)
     */
    function bitsOf(words, minus) {
        var on = [];
        words.forEach(function (w) {
            positions(w).forEach(function (p) {
                if (on.indexOf(p) < 0) on.push(p);
            });
        });
        return on.filter(function (p) {
            return !minus || minus.indexOf(p) < 0;
        })
            .sort(function (a, b) {
                return a - b;
            });
    }

    /**
     * 칸 i 의 가로 좌표.
     *
     * @param i 칸 번호
     * @returns x 좌표
     */
    function cellX(i) {
        return X0 + i * DX;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '블룸 필터',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '켜진 칸 · 추가' },
            { tone: 'ok', text: '확인한 칸 (1)' },
            { tone: 'warn', text: '공유한 칸 · 거짓 양성' },
            { tone: 'bad', text: '0 · 삭제로 꺼진 칸' }
        ],

        /**
         * 비트 16칸 한 줄과 그 위의 원소 블록을 그린다. 해시 위치마다 선을 뻗어 칸을 켜거나 확인하고,
         * 단계 결과를 칸 아래에 적는다. 이전 단계의 켜진 칸은 켜진 채로 이어진다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var was = prev ? prev.on : [];
            var pos = step.pos;
            var cx = 0;
            pos.forEach(function (i) {
                cx += cellX(i) / pos.length;
            });
            var grow = k.ez(k.seg(t, 0, 0.6));
            var pop = k.back(k.seg(t, 0.4, 0.95));
            var late = t >= 0.55;

            /**
             * 칸 i 가 이번 단계에서 맡는 색. 추가는 새 칸이 강조색, 이미 켜진 칸은 공유 색이다.
             *
             * @param i 칸 번호
             * @returns 톤 이름
             */
            function targetTone(i) {
                var on = step.on.indexOf(i) >= 0 || was.indexOf(i) >= 0;
                if (step.mode === 'add') return was.indexOf(i) >= 0 ? 'warn' : 'accent';
                if (step.mode === 'del') return 'bad';
                return on ? (step.fp ? 'warn' : 'ok') : 'bad';
            }

            if (step.word) {
                pos.forEach(function (i) {
                    k.link(svg, {
                        x1: cx, y1: CHIP_Y + CHIP_HH + CHIP_BODY - 4,
                        x2: k.lerp(cx, cellX(i), grow),
                        y2: k.lerp(CHIP_Y + CHIP_HH + CHIP_BODY - 4, CELL_Y - CELL_HH - 6, grow),
                        tone: targetTone(i), w: 1.8, op: 0.75, head: 7
                    });
                });
                k.box(svg, {
                    cx: cx, cy: CHIP_Y, hw: CHIP_HW, hh: CHIP_HH, body: CHIP_BODY, tone: 'calm',
                    state: 'done'
                });
                k.text(svg, {
                    x: cx, y: CHIP_Y + 1, text: step.word.replace(/^\w+\(|\)$/g, ''), size: 10,
                    bold: true
                });
                var lab = k.text(svg, {
                    x: cx, y: CHIP_Y - CHIP_HH - 30, text: step.word + ' → 칸 ' + pos.join(', '),
                    size: 9, bold: true, tone: targetTone(pos[0]), plate: true
                });
                k.mark(lab, 'label');
            }

            for (var i = 0; i < M; i++) {
                var target = pos.indexOf(i) >= 0;
                var isOn = step.on.indexOf(i) >= 0;
                var wasOn = was.indexOf(i) >= 0;
                var tone = target ? targetTone(i) : (isOn ? 'accent' : 'calm');
                var lit = target && !(step.mode === 'add' && wasOn);
                var rise = lit && isOn ? 8 * pop : 0;
                var x = cellX(i);
                k.box(svg, {
                    cx: x, cy: CELL_Y, hw: CELL_HW, hh: CELL_HH, body: CELL_BODY, tone: tone,
                    state: lit ? 'now' : (isOn ? 'done' : 'idle'), rise: rise
                });
                var shown = (late ? isOn : wasOn) ? '1' : '0';
                k.text(svg, {
                    x: x, y: CELL_Y - rise + 1, text: shown, size: 10, bold: true,
                    dim: shown === '0'
                });
                k.text(svg, {
                    x: x, y: BASE_Y + 22, text: String(i), size: 9, dim: true
                });
            }

            if (step.res) {
                var res = k.text(svg, {
                    x: 0, y: BASE_Y + 84, text: step.res, size: 9, bold: true, wrap: 560,
                    tone: step.resTone, plate: true
                });
                k.mark(res, 'label');
                if (step.note) {
                    k.text(svg, { x: 0, y: BASE_Y + 136, text: step.note,
                        size: 8.5, dim: true, wrap: 560 });
                }
            }

            if (t >= 0.4) {
                if (step.mode === 'query' && !step.fp) {
                    k.fx(svg, { kind: 'spot', cx: cellX(1), cy: CELL_Y, r: 22, tone: 'bad' });
                    k.fx(svg, { kind: 'spot', cx: cellX(12), cy: CELL_Y, r: 22, tone: 'bad' });
                }
                if (step.fp) k.fx(svg, {
                    kind: 'spot', cx: cellX(5), cy: CELL_Y, r: 24, tone: 'warn'
                });
                if (step.mode === 'del') k.fx(svg, {
                    kind: 'spot', cx: cellX(6.5), cy: CELL_Y, r: 34, tone: 'bad'
                });
            }
        }
    });
})();