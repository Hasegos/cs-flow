/**
 * 백트래킹 — 2.5D 시각화
 *
 * 4×4 체스판을 등각 타일로 깔고 4-Queens 를 한 줄씩 푼다. 놓다가 한 줄이 통째로 막히면
 * 그 줄 타일이 빨갛게 변하고, 퀸을 걷어내며 윗줄로 돌아가 다음 칸을 시도한다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var N = 4;
    var U = 64;

    var ROW2 = [
        [2, 0],
        [2, 1],
        [2, 2],
        [2, 3]
    ];

    var ROW3 = [
        [3, 0],
        [3, 1],
        [3, 2],
        [3, 3]
    ];

    var SOLUTION = [
        [0, 1],
        [1, 3],
        [2, 0],
        [3, 2]
    ];

    var GOALS = [
        '퀸을 한 줄씩 놓으며 내려가는 흐름',
        '한 줄이 통째로 막히면 윗줄로 되돌아가는 백트래킹',
        '막힌 갈래는 더 내려가지 않고 잘라 내는 가지치기'
    ];

    var STEPS = [
        {
            key: 'intro', name: '시작', kind: '원리', goal: 0,
            title: '빈 보드에서 시작합니다',
            body: '4×4 보드에 퀸 네 개를 서로 공격하지 못하게 놓는 문제입니다. 한 줄에 하나씩, '
                + '왼쪽 열부터 <code>안전한지</code> 확인하며 놓습니다.',
            sync: 'intro', q: [], hot: [], dead: [], ghost: null, tone: 'accent',
            cap: '빈 보드 — 0행부터 퀸을 한 줄에 하나씩 놓는다',
            hud: [
                ['놓은 퀸', '0 개', ''],
                ['되돌아감', '0 회', ''],
                ['찾은 정답', '0 / 2', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '같은 열이나 대각선에 퀸이 있으면 그 칸은 건너뜁니다.'
            },
            wide: true
        },
        {
            key: 'place', name: '놓기', kind: '원리', goal: 0,
            title: '안전한 칸에 놓고 내려갑니다',
            body: '0행은 열 0 이 비어 있어 바로 놓습니다. 1행은 열 0(같은 열), 열 1(대각선)이 막혀 '
                + '<code>열 2</code> 에 놓습니다.',
            sync: 'place', q: [[0, 0], [1, 2]], hot: [[0, 0], [1, 2]], dead: [], ghost: null,
            tone: 'accent', cap: '0행은 열 0, 1행은 열 2 가 안전해서 퀸을 놓았다',
            hud: [
                ['놓은 퀸', '2 개', 'good'],
                ['되돌아감', '0 회', ''],
                ['찾은 정답', '0 / 2', '']
            ],
            deltas: [
                ['+', '0행 열 0 에 퀸'],
                ['+', '1행 열 2 에 퀸']
            ]
        },
        {
            key: 'stuck2', name: '막힘 1', kind: '함정', goal: 1,
            title: '2행이 통째로 막혔습니다',
            body: '열 0 과 열 2 는 같은 열, 열 1 과 열 3 은 1행 퀸의 대각선입니다. 안전한 칸이 하나도 없으니 '
                + '더 내려가지 않고 <code>한 줄 위로 돌아갑니다</code>.',
            sync: 'backtrack', q: [[0, 0], [1, 2]], hot: ROW2, dead: ROW2, ghost: null,
            tone: 'accent', cap: '2행의 네 칸이 모두 같은 열이거나 대각선이다',
            hud: [
                ['놓은 퀸', '2 개', ''],
                ['되돌아감', '1 회', 'warn'],
                ['찾은 정답', '0 / 2', '']
            ],
            deltas: [
                ['-', '2행: 안전한 칸 0 개'],
                ['~', '3행 이후는 볼 필요 없음']
            ],
            callout: {
                kind: 'warn',
                title: '가지치기',
                body: '막힌 줄 아래의 모든 배치를 건너뛰기 때문에 완전탐색보다 훨씬 빠릅니다.'
            }
        },
        {
            key: 'undo1', name: '걷어내기', kind: '원리', goal: 1,
            title: '방금 놓은 퀸을 걷어냅니다',
            body: '1행 열 2 의 퀸을 치웁니다. 치우지 않으면 다음 시도가 이미 없는 퀸과 충돌 검사를 하게 됩니다. '
                + '1행은 아직 열 3 이 남았습니다.',
            sync: 'remove', q: [[0, 0]], hot: [[1, 2]], dead: [], ghost: [1, 2], tone: 'accent',
            cap: '1행의 퀸을 치우고 다음 열 3 을 시도한다',
            hud: [
                ['놓은 퀸', '1 개', ''],
                ['되돌아감', '1 회', 'warn'],
                ['찾은 정답', '0 / 2', '']
            ],
            deltas: [
                ['-', '1행 퀸 제거'],
                ['~', '1행의 다음 열: 3']
            ]
        },
        {
            key: 'stuck3', name: '막힘 2', kind: '함정', goal: 1,
            title: '이번에는 3행에서 막힙니다',
            body: '1행은 열 3, 2행은 열 1 에 놓아 한 줄 더 내려갔지만 3행의 네 칸이 모두 막혔습니다. '
                + '2행에는 다른 열이 없어 또 위로 돌아갑니다.',
            sync: 'backtrack', q: [[0, 0], [1, 3], [2, 1]], hot: ROW3, dead: ROW3, ghost: null,
            tone: 'accent', cap: '1행 열 3, 2행 열 1 까지 놓았지만 3행이 막혔다',
            hud: [
                ['놓은 퀸', '3 개', ''],
                ['되돌아감', '2 회', 'warn'],
                ['찾은 정답', '0 / 2', '']
            ],
            deltas: [
                ['+', '1행 열 3, 2행 열 1'],
                ['-', '3행: 안전한 칸 0 개']
            ]
        },
        {
            key: 'undo2', name: '걷어내기', kind: '원리', goal: 1,
            title: '맨 위까지 되돌아갑니다',
            body: '2행과 1행의 갈래도 다 확인했으니 퀸을 모두 걷어내고 0행의 퀸도 치웁니다. '
                + '0행은 열 0 을 포기하고 <code>열 1</code> 로 넘어갑니다.',
            sync: 'remove', q: [], hot: [[0, 0]], dead: [], ghost: [0, 0], tone: 'accent',
            cap: '0행의 퀸까지 치우고 열 1 부터 다시 시작한다',
            hud: [
                ['놓은 퀸', '0 개', ''],
                ['되돌아감', '3 회', 'warn'],
                ['찾은 정답', '0 / 2', '']
            ],
            deltas: [
                ['-', '퀸 전부 제거'],
                ['~', '0행의 다음 열: 1']
            ]
        },
        {
            key: 'solved', name: '정답', kind: '원리', goal: 2,
            title: '막힘 없이 끝까지 내려갑니다',
            body: '0행 열 1 에서 시작하면 1행 열 3, 2행 열 0, 3행 열 2 가 차례로 안전합니다. '
                + '마지막 줄까지 놓았으니 정답 하나를 찾았습니다.',
            sync: 'solution', q: SOLUTION, hot: SOLUTION, dead: [], ghost: null, tone: 'ok',
            cap: '[1, 3, 0, 2] — 네 줄 모두 안전하게 놓였다',
            hud: [
                ['놓은 퀸', '4 개', 'good'],
                ['되돌아감', '3 회', ''],
                ['찾은 정답', '1 / 2', 'good']
            ],
            deltas: [
                ['+', '배치 [1, 3, 0, 2] 완성']
            ]
        },
        {
            key: 'all', name: '정리', kind: '트레이드오프', goal: 2,
            title: '모든 갈래를 확인했습니다',
            body: '남은 갈래를 마저 훑으면 정답은 <code>[1, 3, 0, 2]</code> 와 <code>[2, 0, 3, 1]</code> '
                + '두 개입니다. 256 가지를 다 보지 않고 막힌 갈래를 잘라 내며 찾았습니다.',
            sync: 'done', q: SOLUTION, hot: [], dead: [], ghost: null, tone: 'ok',
            cap: '정답은 총 2 개 — 막힌 갈래는 들어가 보지도 않았다',
            hud: [
                ['놓은 퀸', '4 개', ''],
                ['되돌아감', '3 회', ''],
                ['찾은 정답', '2 / 2', 'good']
            ],
            deltas: [
                ['+', '정답 2 개'],
                ['-', '막다른 갈래는 가지치기']
            ],
            callout: {
                kind: 'tip',
                title: '정리',
                body: '시도 → 막히면 취소 → 다른 선택. 취소를 잊지 않는 것이 백트래킹의 핵심입니다.'
            },
            wide: true
        }
    ];

    /**
     * 타일 (r, c) 의 가운데 좌표. 판 전체가 원점에 오도록 맞춘다.
     *
     * @param r 행
     * @param c 열
     * @returns 점 { x, y }
     */
    function pos(r, c) {
        return { x: (c - r) * U, y: (c + r) * U * 0.5 - 1.5 * U };
    }

    /**
     * 목록에 (r, c) 가 들어 있는지 본다.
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

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '백트래킹 4-Queens',
        pad: 16,
        aspect: 1.3,
        minW: 520,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '놓은 퀸' },
            { tone: 'bad', text: '막힌 칸' },
            { tone: 'warn', text: '걷어낸 퀸' },
            { tone: 'ok', text: '정답 배치' }
        ],

        /**
         * 4×4 체스판을 등각 타일로 그린다. 놓인 퀸은 ♛, 한 줄이 통째로 막히면 그 줄 타일을 빨갛게
         * ✕ 로 채우고, 걷어내는 퀸은 주황으로 흐려지며 사라진다. 밑에 한 줄 설명을 단다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var r, c, p;
            for (r = 0; r < N; r++) {
                p = pos(r, -1.3);
                k.text(svg, { x: p.x, y: p.y, text: r + '행', size: 10.5, dim: true });
                p = pos(-1.3, r);
                k.text(svg, { x: p.x, y: p.y, text: '열 ' + r, size: 10.5, dim: true });
            }
            for (r = 0; r < N; r++) {
                for (c = 0; c < N; c++) {
                    p = pos(r, c);
                    var queen = has(step.q, r, c);
                    var dead = has(step.dead, r, c);
                    var ghost = step.ghost && step.ghost[0] === r && step.ghost[1] === c;
                    var hot = has(step.hot, r, c);
                    var tone = dead ? 'bad' : (ghost ? 'warn' : (queen ? step.tone : 'calm'));
                    var rise = hot && !dead ? 7 * k.back(k.seg(t, 0.15, 0.8)) : 0;
                    k.box(svg, {
                        cx: p.x, cy: p.y, hw: U * 0.92, hh: U * 0.46, body: 16, tone: tone,
                        state: hot ? 'now' : (queen ? 'done' : 'idle'), rise: rise
                    });
                    if (dead) {
                        k.text(svg, {
                            x: p.x, y: p.y, text: '✕', size: 12, bold: true, tone: 'bad',
                            op: k.ez(k.seg(t, 0.1 + 0.12 * c, 0.4 + 0.12 * c))
                        });
                    } else if (queen) {
                        var fresh = has(step.hot, r, c) && !has(prev ? prev.q : [], r, c);
                        k.text(svg, {
                            x: p.x, y: p.y - 5 - rise, text: '♛', size: 15, bold: true,
                            tone: step.tone === 'ok' ? 'ok' : 'accent',
                            op: fresh ? k.ez(k.seg(t, 0.3, 0.9)) : 1
                        });
                    } else if (ghost) {
                        k.text(svg, {
                            x: p.x, y: p.y - 5 - rise, text: '♛', size: 15, bold: true,
                            tone: 'warn',
                            op: 1 - k.ez(k.seg(t, 0.1, 0.8))
                        });
                    }
                }
            }
            var mid = pos(step.dead.length ? step.dead[0][0] : 0, 1.5);
            if (step.dead.length && t >= 0.25) {
                k.fx(svg, { cx: mid.x, cy: mid.y, r: 34, kind: 'burst', tone: 'bad' });
            }
            if (step.ghost) {
                p = pos(step.ghost[0], step.ghost[1]);
                k.fx(svg, { cx: p.x, cy: p.y, r: 22, kind: 'spot', tone: 'warn' });
            }
            if (step.tone === 'ok' && step.hot.length) {
                step.hot.forEach(function (h) {
                    var q = pos(h[0], h[1]);
                    k.fx(svg, { cx: q.x, cy: q.y, r: 22, kind: 'pop', tone: 'ok' });
                });
            }
            k.mark(k.text(svg, {
                x: 0, y: 3.4 * U, text: step.cap, size: 12, bold: true,
                tone: step.dead.length ? 'bad' : (step.tone === 'ok' ? 'ok' : undefined), wrap: 520
            }), 'label');
        }
    });
})();