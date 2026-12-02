/**
 * 엔디언 — 2.5D 시각화
 *
 * 값 하나를 바이트 넷으로 쪼개고, 그것이 메모리에 놓이는 순서를 두 줄로 견준다.
 * 윗줄은 빅 엔디언, 아랫줄은 리틀 엔디언이다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var BYTES = ['12', '34', '56', '78'];
    var BASE = 0x1000;
    var CW = 90, GAP = 20;
    var ROW_VAL = -120;
    var ROW_BIG = 10;

    var GOALS = [
        '여러 바이트짜리 값이 메모리에 어떻게 놓이는지',
        '빅 엔디언과 리틀 엔디언이 정확히 무엇이 다른지',
        '바뀌는 단위가 바이트이지 비트가 아니라는 것',
        '한 바이트짜리 값에는 왜 엔디언이 없는지'
    ];

    var STEPS = [
        {
            key: 'value', name: '값', kind: '원리', goal: 0,
            title: '값 하나가 바이트 넷입니다',
            body: '32비트 값 <code>0x12345678</code> 은 바이트 네 개 <code>12 34 56 78</code> 로 이뤄집니다. 왼쪽 '
                + '<code>12</code> 가 가장 큰 자릿수(MSB) 바이트, 오른쪽 <code>78</code> 이 가장 작은 자릿수(LSB) '
                + '바이트입니다.',
            big: false, little: false,
            hud: [
                ['값', '0x12345678', ''],
                ['낮은 주소에 오는 바이트', '아직', ''],
                ['바이트 수', '4 개', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '값은 하나인데 메모리 칸은 넷입니다. 어느 바이트를 먼저 넣을지 정해야 합니다.'
            },
            value: 0
        },
        {
            key: 'big', name: '빅', kind: '원리', goal: 1,
            title: '빅 엔디언 — 큰 자릿수부터',
            body: '가장 큰 자릿수 바이트를 가장 낮은 주소에 먼저 넣습니다. 메모리를 낮은 주소부터 읽으면 '
                + '<code>12 34 56 78</code> — 값을 쓴 모양 그대로 보입니다. 네트워크 바이트 순서가 이 방식입니다.',
            big: true, little: false,
            hud: [
                ['값', '0x12345678', ''],
                ['낮은 주소에 오는 바이트', '12 (MSB)', 'good'],
                ['바이트 수', '4 개', '']
            ],
            deltas: [
                ['+', '낮은 주소부터 12 34 56 78'],
                ['+', '사람이 읽는 순서와 같다']
            ],
            value: 0
        },
        {
            key: 'little', name: '리틀', kind: '원리', goal: 1,
            title: '리틀 엔디언 — 작은 자릿수부터',
            body: '가장 작은 자릿수 바이트를 가장 낮은 주소에 먼저 넣습니다. 낮은 주소부터 <code>78 56 34 12</code> 가 됩니다. '
                + '<code>x86</code> 과 <code>x86-64</code> 가 이 방식입니다.',
            big: true, little: true,
            hud: [
                ['값', '0x12345678', ''],
                ['낮은 주소에 오는 바이트', '78 (LSB)', 'warn'],
                ['바이트 수', '4 개', '']
            ],
            deltas: [
                ['+', '낮은 주소부터 78 56 34 12'],
                ['-', '사람이 읽는 순서와 거꾸로']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '리틀 엔디언은 값을 짧게 잘라 읽을 때 편합니다. 32비트 값의 앞 두 바이트만 읽으면 그대로 16비트 값이 됩니다.'
            },
            value: 0
        },
        {
            key: 'same', name: '비교', kind: '원리', goal: 2,
            title: '값은 같고 순서만 다릅니다',
            body: '두 줄 모두 같은 값 <code>0x12345678</code> 을 담고 있습니다. 바뀌는 것은 '
                + '<strong>바이트가 놓이는 순서</strong>뿐이고, 바이트 하나 안의 비트 모양은 양쪽이 같습니다.',
            big: true, little: true,
            hud: [
                ['값', '0x12345678', 'good'],
                ['낮은 주소에 오는 바이트', '약속에 따라 다름', ''],
                ['바이트 수', '4 개', '']
            ],
            deltas: [
                ['~', '뒤바뀌는 단위: 바이트'],
                ['-', '비트 순서는 바뀌지 않는다']
            ],
            value: 0
        },
        {
            key: 'one', name: '정리', kind: '함정', goal: 3,
            title: '한 바이트에는 순서가 없습니다',
            body: '엔디언은 여러 바이트로 된 값을 메모리에 놓는 순서의 약속입니다. 바이트가 하나뿐이면 '
                + '놓을 순서가 없으므로 <code>char</code> 같은 한 바이트 값은 엔디언의 영향을 받지 않습니다. '
                + '빅 · 리틀 어느 쪽이든 같은 주소에 그대로 놓입니다.',
            big: true, little: true, one: true,
            hud: [
                ['값', '0x78 (1바이트)', 'good'],
                ['낮은 주소에 오는 바이트', '78 하나뿐', 'good'],
                ['바이트 수', '1 개', 'good']
            ],
            deltas: [
                ['~', '바이트 수: 4 → 1'],
                ['+', '엔디언과 무관해짐']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '파일이나 네트워크로 여러 바이트 값을 주고받을 때는 반드시 순서를 맞춰야 합니다. 안 그러면 값이 달라집니다.'
            },
            value: 0
        }
    ];

    /**
     * i 번째 칸의 가운데 x.
     *
     * @param i 칸 번호
     * @returns 가운데 x
     */
    function colX(i) {
        var total = BYTES.length * CW + (BYTES.length - 1) * GAP;
        return -total / 2 + CW / 2 + i * (CW + GAP);
    }

    /**
     * i 번째 칸의 주소를 16진수로 적는다.
     *
     * @param i 칸 번호
     * @returns 주소 글
     */
    function addr(i) {
        return '0x' + (BASE + i).toString(16).toUpperCase();
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '엔디언',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '큰 자릿수(MSB) 쪽' },
            { tone: 'warn', text: '작은 자릿수(LSB) 쪽' },
            { tone: 'calm', text: '메모리 칸' }
        ],

        /**
         * 값 0x12345678 의 바이트 넷을 위에 놓고, 빅 · 리틀 엔디언 줄에 놓이는 순서를 아래에 그린다.
         * 마지막 단계는 바이트 하나(0x78)만 놓는다. 두 줄 모두 같은 주소 한 칸이다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {

            /**
             * 칸의 x. 바이트가 하나뿐인 단계는 모든 줄이 가운데 한 칸이다.
             *
             * @param j 칸 번호
             * @returns 가운데 x
             */
            function px(j) {
                return step.one ? 0 : colX(j);
            }

            for (var i = 0; i < BYTES.length; i++) {
                if (step.one && i !== BYTES.length - 1) continue;
                var tone = i === 0 ? 'accent' : (i === BYTES.length - 1 ? 'warn' : 'calm');
                k.cell(svg, {
                    x: px(i) - CW / 2, y: ROW_VAL - k.u(17), w: CW, h: k.u(34), r: 5,
                    tone: tone, state: 'now'
                });
                k.text(svg, { x: px(i), y: ROW_VAL, text: BYTES[i], size: 11, bold: true });
            }
            if (!step.one) {
                k.text(svg, {
                    x: colX(0), y: ROW_VAL - k.u(32), text: 'MSB', size: 8.5, tone: 'accent'
                });
                k.text(svg, {
                    x: colX(3), y: ROW_VAL - k.u(32), text: 'LSB', size: 8.5, tone: 'warn'
                });
            }
            k.text(svg, {
                x: 0, y: ROW_VAL - k.u(56),
                text: step.one ? '값 0x78 — 바이트 하나' : '값 0x12345678 — 바이트 넷',
                size: 10.5, bold: true
            });

            var litY = ROW_BIG + k.u(90);

            /**
             * 값 칸에서 한 줄의 바이트 칸으로 가는 화살표를 그린다. 칸 뒤에 깔리도록 먼저 그린다.
             *
             * @param y 줄의 y
             * @param flip true 면 바이트를 거꾸로 놓는다(리틀 엔디언)
             */
            function links(y, flip) {
                for (var j = 0; j < BYTES.length; j++) {
                    var src = flip ? BYTES.length - 1 - j : j;
                    if (step.one && src !== BYTES.length - 1) continue;
                    k.link(svg, {
                        x1: px(src), y1: ROW_VAL + k.u(19),
                        x2: px(j), y2: y - k.u(19),
                        arrow: 'end', head: 7,
                        tone: flip ? 'warn' : 'accent',
                        w: 1.8, op: flip ? 0.45 : 0.5, dash: flip ? '6 5' : null
                    });
                }
            }

            /**
             * 한 줄의 바이트 칸을 그리고, 줄 이름을 왼쪽에 적는다.
             *
             * @param y 줄의 y
             * @param flip true 면 바이트를 거꾸로 놓는다(리틀 엔디언)
             * @param label 줄 이름
             */
            function row(y, flip, label) {
                k.text(svg, {
                    x: px(0) - CW / 2 - k.u(8), y: y + k.u(2), anchor: 'end',
                    text: label, size: 10, bold: true, tone: flip ? 'warn' : 'accent'
                });
                for (var j = 0; j < BYTES.length; j++) {
                    var src = flip ? BYTES.length - 1 - j : j;
                    if (step.one && src !== BYTES.length - 1) continue;
                    k.box(svg, {
                        cx: px(j), cy: y, hw: CW / 2, hh: k.u(15), body: k.u(26),
                        tone: src === 0 ? 'accent' : (src === BYTES.length - 1 ? 'warn' : 'calm'),
                        state: 'now'
                    });
                    k.text(svg, {
                        x: px(j), y: y + k.u(2), text: BYTES[src], size: 10.5, bold: true
                    });
                }
            }

            if (step.big) links(ROW_BIG, false);
            if (step.little) links(litY, true);
            if (step.big) row(ROW_BIG, false, '빅 엔디언');
            if (step.little) row(litY, true, '리틀 엔디언');

            if (step.one) {
                k.text(svg, { x: 0, y: litY + k.u(65), text: addr(0), size: 9, dim: true });
            } else if (step.big || step.little) {
                var yl = step.little ? litY : ROW_BIG;
                for (var j = 0; j < BYTES.length; j++) {
                    k.text(svg, { x: colX(j), y: yl + k.u(65), text: addr(j), size: 9, dim: true });
                }
                var yb = yl + k.u(87);
                k.link(svg, {
                    x1: colX(0) - CW / 2, y1: yb, x2: colX(3) + CW / 2, y2: yb,
                    arrow: 'end', head: 8, tone: 'calm', w: 1.6, op: 0.5
                });
                k.text(svg, { x: 0, y: yb + k.u(16), text: '주소가 커지는 방향', size: 8.5, dim: true });
            }
        }
    });
})();