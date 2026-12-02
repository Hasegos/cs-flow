/**
 * 이진 탐색 — 2.5D 시각화
 *
 * 정렬된 16 칸을 한 줄 상자로 놓고 52 를 찾는다. 가운데 상자가 솟아올라 값을 견주고,
 * 틀리면 low · high 표지가 움직이며 한쪽 절반이 흐려진다. 네 번 만에 찾는다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var ARR = [2, 5, 8, 12, 16, 19, 23, 27, 31, 34, 38, 41, 45, 49, 52, 56];
    var TARGET = 52;
    var PER_ROW = 8, GAP = 62, ROW_H = 140;

    var GOALS = [
        '가운데 값과 비교해 한쪽 절반을 통째로 버리는 것',
        'low · mid · high 가 움직이며 범위가 줄어드는 흐름',
        '비교 횟수가 선형 탐색보다 훨씬 적은 이유'
    ];

    var STEPS = [
        {
            key: 'intro', name: '시작', kind: '원리', goal: 0,
            title: '정렬된 배열에서 52 를 찾습니다',
            body: '16 칸이 작은 값부터 정렬되어 있습니다. <code>low</code> 는 맨 앞, <code>high</code> 는 맨 뒤에서 '
                + '시작해 그 사이의 가운데(<code>mid</code>)를 먼저 봅니다.',
            sync: 'intro', low: 0, high: 15, mid: -1, next: [0, 15], cmp: '정렬된 16 칸 — 52 를 찾는다',
            hud: [
                ['비교 횟수', '0 회', ''],
                ['남은 칸', '16 칸', ''],
                ['최대 비교', '4 회', '']
            ],
            callout: {
                kind: 'insight',
                title: '전제',
                body: '정렬되어 있어야 "가운데보다 크면 오른쪽" 이라는 판단이 성립합니다.'
            },
            wide: true
        },
        {
            key: 'mid7', name: '가운데 7', kind: '원리', goal: 0,
            title: '가운데 27 은 52 보다 작습니다',
            body: '<code>mid = (0 + 15) / 2 = 7</code>, 값은 27 입니다. 52 보다 작으니 왼쪽 8 칸에는 52 가 없습니다. '
                + 'low 를 <code>mid + 1 = 8</code> 로 옮겨 왼쪽 절반을 통째로 버립니다.',
            sync: 'go-right', low: 0, high: 15, mid: 7, next: [8, 15],
            cmp: 'arr[7] = 27 < 52 → 오른쪽 절반',
            hud: [
                ['비교 횟수', '1 회', 'good'],
                ['남은 칸', '8 칸', 'good'],
                ['최대 비교', '4 회', '']
            ],
            deltas: [
                ['~', 'low: 0 → 8'],
                ['-', '버린 칸: 8 개']
            ]
        },
        {
            key: 'mid11', name: '가운데 11', kind: '원리', goal: 1,
            title: '남은 8 칸의 가운데는 41',
            body: '<code>mid = (8 + 15) / 2 = 11</code>, 값은 41 로 또 52 보다 작습니다. low 를 12 로 옮겨 '
                + '남은 칸이 4 개로 줄었습니다.',
            sync: 'go-right', low: 8, high: 15, mid: 11, next: [12, 15],
            cmp: 'arr[11] = 41 < 52 → 오른쪽 절반',
            hud: [
                ['비교 횟수', '2 회', 'good'],
                ['남은 칸', '4 칸', 'good'],
                ['최대 비교', '4 회', '']
            ],
            deltas: [
                ['~', 'low: 8 → 12'],
                ['-', '버린 칸: 4 개 더']
            ]
        },
        {
            key: 'mid13', name: '가운데 13', kind: '원리', goal: 1,
            title: '49 도 52 보다 작습니다',
            body: '<code>mid = (12 + 15) / 2 = 13</code>, 값은 49 입니다. low 를 14 로 옮기면 남은 칸은 두 개뿐입니다. '
                + '비교 한 번에 범위가 절반씩 줄고 있습니다.',
            sync: 'go-right', low: 12, high: 15, mid: 13, next: [14, 15],
            cmp: 'arr[13] = 49 < 52 → 오른쪽 절반',
            hud: [
                ['비교 횟수', '3 회', 'good'],
                ['남은 칸', '2 칸', 'good'],
                ['최대 비교', '4 회', '']
            ],
            deltas: [
                ['~', 'low: 12 → 14'],
                ['-', '버린 칸: 2 개 더']
            ]
        },
        {
            key: 'hit', name: '찾음', kind: '원리', goal: 1,
            title: '네 번째 비교에서 찾았습니다',
            body: '<code>mid = (14 + 15) / 2 = 14</code>, 값이 정확히 52 입니다. 16 칸을 네 번 비교해서 찾았습니다.',
            sync: 'found', low: 14, high: 15, mid: 14, next: [14, 14], cmp: 'arr[14] = 52 → 찾았다',
            hud: [
                ['비교 횟수', '4 회', 'good'],
                ['남은 칸', '1 칸', 'good'],
                ['최대 비교', '4 회', '']
            ],
            deltas: [
                ['+', '인덱스 14 에서 발견']
            ]
        },
        {
            key: 'wrap', name: '정리', kind: '트레이드오프', goal: 2,
            title: '매번 절반이라 log n 번',
            body: '범위가 비교마다 절반이 되니 n 칸에서 최대 <code>log₂n</code> 번이면 끝납니다. 같은 배열을 앞에서부터 '
                + '훑는 선형 탐색은 15 번을 비교합니다. 칸이 100 만 개여도 이진 탐색은 20 번 안팎입니다.',
            sync: 'done', low: 14, high: 15, mid: 14, next: [14, 14], cmp: '이진 4 번  vs  선형 15 번',
            hud: [
                ['이진 탐색', '4 회', 'good'],
                ['선형 탐색', '15 회', 'bad'],
                ['시간복잡도', 'O(log n)', 'good']
            ],
            deltas: [
                ['~', '이진 4 번 / 선형 15 번']
            ],
            callout: {
                kind: 'tip',
                title: '정리',
                body: '정렬 비용이 이미 들어간 데이터에서 자주 찾을 때 이진 탐색이 이깁니다.'
            },
            wide: true
        }
    ];

    STEPS.forEach(function (s) {
        s.focus = '-250 -150 500 340';
    });

    /**
     * 칸 i 의 가운데 x 좌표. 16 칸을 8 칸씩 두 줄로 놓는다.
     *
     * @param i 칸 번호 (소수면 두 칸 사이)
     * @returns x 좌표
     */
    function cx(i) {
        return (i % PER_ROW - (PER_ROW - 1) / 2) * GAP;
    }

    /**
     * 칸 i 가 놓인 줄의 가운데 y 좌표.
     *
     * @param i 칸 번호
     * @returns y 좌표
     */
    function cy(i) {
        return Math.floor(i / PER_ROW) * ROW_H - ROW_H / 2;
    }

    /**
     * 표지(low · high)를 칸 아래에 그린다. 두 끝 칸이 같은 줄이면 미끄러지고, 줄이 다르면 중간에 건너뛴다.
     *
     * @param k 그리기 도구
     * @param svg 그릴 SVG 루트
     * @param from 이전 칸 번호
     * @param to 다음 칸 번호
     * @param at 지금 칸 번호 (이전과 다음 사이를 오간다)
     * @param ease 이전에서 다음으로 가는 진행도 (0~1)
     * @param text 표지 글
     * @param tone 색
     * @param side 두 표지가 이웃할 때 벌리는 방향 (-1 왼쪽, 1 오른쪽, 0 가운데)
     */
    function drawMark(k, svg, from, to, at, ease, text, tone, side) {
        var sameRow = Math.floor(from / PER_ROW) === Math.floor(to / PER_ROW);
        var i = sameRow ? at : (ease < 0.5 ? from : to);
        k.text(svg, {
            x: cx(i) - (side || 0) * 14, y: cy(i) + 70, text: text, size: 9.5, bold: true,
            tone: tone, plate: true,
            anchor: side ? (side < 0 ? 'end' : 'start') : 'middle'
        });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '이진 탐색',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '아직 남은 범위' },
            { tone: 'warn', text: 'mid — 지금 비교하는 칸' },
            { tone: 'ok', text: '찾은 값' },
            { tone: 'calm', text: '버린 절반' }
        ],

        /**
         * 정렬된 16 칸을 한 줄 상자로 그린다. mid 칸은 솟아오르고 그 위에 mid 표지와 아래에 비교 글이 붙는다. low · high 표지는 이전 범위에서 다음
         * 범위로 미끄러지고 버려진 칸은 흐려진다. 마지막 단계에서는 찾은 칸만 남기고 이진 · 선형 비교 횟수를 적는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i;
            var over = step.key === 'wrap';
            var found = step.key === 'hit' || over;
            k.text(svg, {
                x: 0, y: -ROW_H / 2 - 62, text: '찾는 값 ' + TARGET, size: 11, bold: true, tone: 'ok'
            });
            for (i = 0; i < ARR.length; i++) {
                var inRange = i >= step.next[0] && i <= step.next[1];
                var isMid = i === step.mid;
                var lit = over ? isMid : (isMid || inRange);
                var rise = isMid && !over ? 8 * k.back(k.seg(t, 0.15, 0.8)) : 0;
                var tone = isMid ? (found ? 'ok' : 'warn') : (lit ? 'accent' : 'calm');
                k.box(svg, {
                    cx: cx(i), cy: cy(i), hw: 27, hh: 12, body: 15, tone: tone,
                    state: isMid ? 'now' : (lit ? 'done' : 'idle'), rise: rise
                });
                k.text(svg, {
                    x: cx(i), y: cy(i) + 1 - rise, text: String(ARR[i]), size: 11,
                    bold: isMid || lit,
                    dim: !lit && !isMid
                });
                k.text(svg, { x: cx(i), y: cy(i) + 48, text: String(i), size: 8.5, dim: true });
            }
            var ease = k.ez(k.seg(t, 0.4, 0.9));
            var lo = k.lerp(step.low, step.next[0], ease);
            var hi = k.lerp(step.high, step.next[1], ease);
            if (!over) {
                if (Math.abs(hi - lo) < 0.7) {
                    drawMark(k, svg, step.low, step.next[0], lo, ease, '▲ low = high', 'warn');
                } else {
                    var near = hi - lo < 1.5;
                    drawMark(k, svg, step.low, step.next[0], lo, ease,
                        '▲ low', 'accent', near ? -1 : 0);
                    drawMark(k, svg, step.high, step.next[1], hi, ease,
                        '▲ high', 'warn', near ? 1 : 0);
                }
            }
            if (step.mid >= 0 && !over) {
                k.text(svg, {
                    x: cx(step.mid), y: cy(step.mid) - 42 - 8 * k.back(k.seg(t, 0.15, 0.8)),
                    text: 'mid ' + step.mid,
                    size: 10.5, bold: true, tone: found ? 'ok' : 'warn', plate: true
                });
            }
            k.mark(k.text(svg, {
                x: 0, y: ROW_H / 2 + 112, text: step.cmp, size: 11, bold: true,
                tone: found ? 'ok' : undefined, plate: true, wrap: 540
            }), 'label');
            if (step.mid >= 0 && t >= 0.5 && !over) {
                k.fx(svg, {
                    cx: cx(step.mid), cy: cy(step.mid), r: 34, kind: found ? 'pop' : 'spot',
                    tone: found ? 'ok' : 'warn'
                });
            }
        }
    });
})();