/**
 * DP 기초(0/1 배낭) — 2.5D 시각화
 *
 * 아이템 세 개 · 용량 5 인 배낭 문제의 DP 표를 평면 격자로 깐다. 행이 아이템 수, 열이 용량이다.
 * 한 행씩 채우며 점화식을 한 칸 보이고, 마지막에 표를 거슬러 올라가 어떤 아이템을 골랐는지 복원한다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var ROWS = 4;
    var COLS = 6;

    var DP = [
        [0, 0, 0, 0, 0, 0],
        [0, 0, 3, 3, 3, 3],
        [0, 0, 3, 4, 4, 7],
        [0, 0, 3, 4, 5, 7]
    ];

    var HEADS = [
        ['없음', ''],
        ['아이템 1', '무게2·값3'],
        ['아이템 2', '무게3·값4'],
        ['아이템 3', '무게4·값5']
    ];

    var CELL_W = 52, CELL_H = 42, PITCH_X = 57, PITCH_Y = 50;

    var PATH = [
        [3, 5, 'warn'],
        [2, 5, 'ok'],
        [1, 2, 'ok']
    ];

    var GOALS = [
        '작은 문제의 답을 표 한 칸에 저장해 두는 것',
        '안 넣을 때와 넣을 때 중 큰 값을 고르는 점화식',
        '표를 거슬러 올라가 어떤 아이템을 골랐는지 복원하는 것'
    ];

    var STEPS = [
        {
            key: 'intro', name: '표 만들기', kind: '원리', goal: 0,
            title: '빈 표에서 시작합니다',
            body: '행은 <code>쓸 수 있는 아이템 수</code>, 열은 <code>배낭 용량</code>입니다. 한 칸은 "그 조건에서 담을 수 '
                + '있는 최대 가치" 입니다. 아이템이 없거나 용량이 0 이면 가치는 0 입니다(기저 사례).',
            rows: 0, extra: [], now: [], path: false, cap: ['아이템·용량이 0 이면 0', '배낭 용량은 5'],
            hud: [
                ['채운 칸', '0 / 15', ''],
                ['지금 칸', '—', ''],
                ['최대 가치', '—', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '큰 문제를 작은 문제로 나누고 답을 저장해 두면 같은 계산을 다시 하지 않습니다.'
            }
        },
        {
            key: 'row1', name: '아이템 1', kind: '원리', goal: 0,
            title: '첫 아이템 행을 채웁니다',
            body: '아이템 1 은 무게 2, 가치 3 입니다. 용량 0, 1 에서는 못 넣어 0, 용량 2 부터는 넣을 수 있어 '
                + '<code>3</code> 이 됩니다.',
            rows: 1, extra: [],
            now: [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5]],
            path: false, cap: ['아이템 1 은 무게 2', '용량 2 부터 가치 3'],
            hud: [
                ['채운 칸', '5 / 15', 'good'],
                ['지금 칸', '행 1', ''],
                ['최대 가치', '3', '']
            ],
            deltas: [
                ['+', '용량 2 이상: 가치 3']
            ]
        },
        {
            key: 'cell23', name: '한 칸 자세히', kind: '원리', goal: 1,
            title: '점화식을 한 칸으로 봅니다',
            body: '아이템 2(무게 3, 가치 4)를 용량 3 에서 보면 <code>안 넣을 때 3</code>(위 칸), '
                + '<code>넣을 때 4</code>(남은 용량 0 의 값 0 + 가치 4) 입니다. 큰 쪽 4 를 씁니다.',
            rows: 1, extra: [[2, 3]], now: [[2, 3]], path: false, from: [[1, 3], [1, 0]],
            cap: ['dp[2][3] = max(안 넣음, 넣음)', '= max(dp[1][3], dp[1][0]+4)', '= max(3, 4) = 4'],
            hud: [
                ['채운 칸', '6 / 15', 'good'],
                ['지금 칸', 'dp[2][3]', 'warn'],
                ['최대 가치', '4', '']
            ],
            deltas: [
                ['~', 'max(3, 0 + 4) = 4']
            ]
        },
        {
            key: 'row2', name: '아이템 2', kind: '원리', goal: 1,
            title: '두 번째 행을 마저 채웁니다',
            body: '용량 5 에서는 안 넣으면 3, 넣으면 남은 용량 2 의 값 3 에 가치 4 를 더해 <code>7</code> 입니다. '
                + '두 아이템을 함께 담는 편이 낫습니다.',
            rows: 2, extra: [], now: [[2, 1], [2, 2], [2, 4], [2, 5]], path: false,
            cap: ['dp[2][5] = max(3, 3+4) = 7', '두 아이템을 같이 담는다'],
            hud: [
                ['채운 칸', '10 / 15', 'good'],
                ['지금 칸', '행 2', ''],
                ['최대 가치', '7', 'good']
            ],
            deltas: [
                ['~', 'dp[2][5]: 3 → 7']
            ]
        },
        {
            key: 'row3', name: '아이템 3', kind: '트레이드오프', goal: 1,
            title: '세 번째 행으로 표가 완성됩니다',
            body: '아이템 3(무게 4, 가치 5)은 용량 4 에서 <code>5</code> 를 만들지만 용량 5 에서는 넣어 봐야 5 로, '
                + '안 넣은 7 보다 작아 7 이 그대로입니다. 오른쪽 아래 칸 7 이 최적 값입니다.',
            rows: 3, extra: [],
            now: [[3, 1], [3, 2], [3, 3], [3, 4], [3, 5]],
            path: false,
            cap: ['dp[3][5] = max(7, 0+5) = 7', '아이템 3 은 득이 없다'],
            hud: [
                ['채운 칸', '15 / 15', 'good'],
                ['지금 칸', '행 3', ''],
                ['최대 가치', '7', 'good']
            ],
            deltas: [
                ['+', 'dp[3][4]: 5'],
                ['-', 'dp[3][5] 는 7 그대로']
            ]
        },
        {
            key: 'trace', name: '역추적', kind: '원리', goal: 2,
            title: '표를 거슬러 올라갑니다',
            body: '오른쪽 아래에서 위 칸과 값을 견줍니다. 같으면 그 아이템은 안 쓴 것이고(아이템 3), 다르면 쓴 것이라 '
                + '용량을 무게만큼 줄여 한 행 위로 갑니다(아이템 2 → 용량 2 → 아이템 1).',
            rows: 3, extra: [], now: [[3, 5], [2, 5], [1, 2]], path: true,
            cap: ['7 = 위 칸 7 → 3 제외', '7 ≠ 위 칸 3 → 2 선택', '3 ≠ 위 칸 0 → 1 선택'],
            hud: [
                ['채운 칸', '15 / 15', ''],
                ['고른 아이템', '2, 1', 'good'],
                ['남은 용량', '0', '']
            ],
            deltas: [
                ['-', '아이템 3 제외'],
                ['+', '아이템 2, 1 선택']
            ]
        },
        {
            key: 'wrap', name: '정리', kind: '트레이드오프', goal: 2,
            title: '답은 아이템 1 과 2',
            body: '선택은 <code>아이템 1, 2</code>, 총 무게 5, 총 가치 7 로 표의 최적값과 정확히 일치합니다. '
                + '표 크기만큼(아이템 수 × 용량) 계산해서 모든 조합을 따지지 않고 답을 얻었습니다.',
            rows: 3, extra: [], now: [], path: true, cap: ['아이템 1 + 2 선택', '총 무게 5 · 총 가치 7'],
            hud: [
                ['채운 칸', '15 / 15', ''],
                ['고른 아이템', '1, 2', 'good'],
                ['최대 가치', '7', 'good']
            ],
            deltas: [
                ['+', '총 가치 7 · 총 무게 5']
            ],
            callout: {
                kind: 'tip',
                title: '비교',
                body: '모든 조합을 보면 2ⁿ, 표를 채우면 n × 용량 입니다.'
            }
        }
    ];

    STEPS.forEach(function (S) {
        S.wide = true;
    });

    /**
     * 표 칸 (r, c) 의 가운데 좌표.
     *
     * @param r 행 (아이템 수)
     * @param c 열 (용량)
     * @returns 점 { x, y }
     */
    function pos(r, c) {
        return { x: c * PITCH_X, y: r * PITCH_Y };
    }

    /**
     * 목록에 칸 (r, c) 가 들어 있는지 본다.
     *
     * @param list [[행, 열], …]
     * @param r 행
     * @param c 열
     * @returns 들어 있으면 true
     */
    function has(list, r, c) {
        for (var i = 0; i < list.length; i++) if (list[i][0] === r && list[i][1] === c) return true;
        return false;
    }

    /**
     * 두 칸 사이에 화살표를 긋는다. 양 끝은 칸 가운데의 숫자를 피해 조금 물러난다.
     *
     * @param k 그리기 도구
     * @param svg 그릴 SVG 루트
     * @param a 시작 칸 { x, y }
     * @param b 도착 칸 { x, y }
     * @param tone 톤
     * @param dash 점선 모양. 없으면 실선
     */
    function arrow(k, svg, a, b, tone, dash) {
        var dx = b.x - a.x, dy = b.y - a.y;
        var s = 15 / (Math.sqrt(dx * dx + dy * dy) || 1);
        k.link(svg, {
            x1: a.x + dx * s, y1: a.y + dy * s, x2: b.x - dx * s, y2: b.y - dy * s,
            tone: tone, w: 2.4, op: 0.9, head: 8, dash: dash
        });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '0/1 배낭 DP 표',
        pad: 10,
        aspect: 1.3,
        minW: 440,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'warn', text: '지금 채우는 칸' },
            { tone: 'accent', text: '채운 칸' },
            { tone: 'ok', text: '고른 아이템의 칸' },
            { tone: 'calm', text: '기저 사례 · 빈 칸' }
        ],

        /**
         * 행 4(아이템 수) × 열 6(용량) 격자로 DP 표를 그린다. 새로 채우는 칸은 강조되며 값이 나타나고, 점화식 단계에서는 근거가 된 두 칸에서 화살표가
         * 모인다. 역추적 단계에서는 고른 칸을 초록으로 잇는다. 아래에 지금 계산식을 적는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var r, c, p;
            var headW = k.textW('무게2·값3', 9) + 10;
            var headX = -CELL_W / 2 - 8;
            var left = headX - headW, right = pos(0, COLS - 1).x + CELL_W / 2;
            k.text(svg, {
                x: pos(0, COLS - 1).x / 2, y: -74, text: '배낭 용량 →', size: 10, bold: true, dim: true
            });
            for (c = 0; c < COLS; c++) {
                k.text(svg, {
                    x: pos(0, c).x, y: -42, text: String(c), size: 11, bold: true, dim: true
                });
            }
            for (r = 0; r < ROWS; r++) {
                p = pos(r, 0);
                var two = HEADS[r][1] !== '';
                k.text(svg, {
                    x: headX, y: p.y - (two ? 9 : 0), anchor: 'end', text: HEADS[r][0], size: 10,
                    bold: true
                });
                if (two) {
                    k.text(svg, {
                        x: headX, y: p.y + 10, anchor: 'end', text: HEADS[r][1], size: 9
                    });
                }
            }
            for (r = 0; r < ROWS; r++) {
                for (c = 0; c < COLS; c++) {
                    p = pos(r, c);
                    var base = r === 0 || c === 0;
                    var lit = has(step.now, r, c);
                    var filled = base || r <= step.rows || has(step.extra, r, c);
                    var tone = 'calm';
                    if (lit) tone = 'warn';
                    else if (filled && !base) tone = 'accent';
                    if (step.path) {
                        for (var q = 0; q < PATH.length; q++) {
                            if (PATH[q][0] === r && PATH[q][1] === c) tone = PATH[q][2];
                        }
                    }
                    k.cell(svg, {
                        x: p.x - CELL_W / 2, y: p.y - CELL_H / 2, w: CELL_W, h: CELL_H, r: 7,
                        tone: tone, state: lit ? 'now' : (filled ? 'done' : 'idle')
                    });
                    if (filled) {
                        k.text(svg, {
                            x: p.x, y: p.y, text: String(DP[r][c]), size: 12.5, bold: lit || !base,
                            dim: base && !lit, op: lit ? k.ez(k.seg(t, 0.4, 0.9)) : 1
                        });
                    }
                }
            }
            if (step.from) {
                var dst = pos(step.extra[0][0], step.extra[0][1]);
                step.from.forEach(function (f) {
                    arrow(k, svg, pos(f[0], f[1]), dst, 'accent', '6 5');
                });
            }
            if (step.path && step.key === 'trace') {
                for (var s = 0; s < PATH.length; s++) {
                    var a = pos(PATH[s][0], PATH[s][1]);
                    var b = s + 1 < PATH.length ? pos(PATH[s + 1][0], PATH[s + 1][1]) : pos(0, 0);
                    arrow(k, svg, a, b, PATH[s][2], s === 0 ? '6 5' : undefined);
                }
            }
            var capTop = pos(ROWS - 1, 0).y + CELL_H / 2 + 32;
            step.cap.forEach(function (line, i) {
                k.text(svg, {
                    x: (left + right) / 2, y: capTop + i * 27, text: line, size: 11, bold: true,
                    tone: step.key === 'wrap' ? 'ok' : undefined
                });
            });
        }
    });
})();