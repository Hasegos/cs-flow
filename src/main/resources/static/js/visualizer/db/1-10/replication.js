/**
 * 데이터베이스 복제 — 2.5D 시각화
 *
 * 클라이언트, 프라이머리, 레플리카를 상자로 놓고 쓰기가 복제되는 순서를 보여준다.
 * 커밋 응답과 복제 ACK 의 순서에 따라 장애 때 잃는 데이터가 달라지는 것을 설명한다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        ['CLIENT', -250, 0, ['쓰기 #4']],
        ['PRIMARY', 0, 0, ['#1 #2 #3']],
        ['REPLICA', 250, 0, ['#1 #2 #3']]
    ];

    var GOALS = [
        '원본과 복제 로그의 차이',
        '커밋 응답과 복제 ACK 순서',
        '장애 시 데이터 손실 위험'
    ];

    var STEPS = [
        {
            key: 'intro', name: '동일한 로그', kind: '원리', goal: 0,
            title: '동일한 로그',
            body: '두 서버가 로그 #3까지 같은 상태입니다.',
            hot: 1, records: {}, edges: [], visited: [], flow: '로그 #3',
            hud: [
                ['PRIMARY 로그', '#1 ~ #3', ''],
                ['대상', 'PRIMARY', ''],
                ['REPLICA 로그', '#1 ~ #3', '']
            ],
            wide: true
        },
        {
            key: 'write', name: '쓰기 요청', kind: '원리', goal: 0,
            title: '쓰기 요청',
            body: '클라이언트가 PRIMARY에 #4를 보냅니다.',
            hot: 0, records: {}, edges: [[0, 1]], visited: [1], flow: 'INSERT #4',
            hud: [
                ['PRIMARY 로그', '#1 ~ #3', ''],
                ['대상', 'CLIENT', ''],
                ['REPLICA 로그', '#1 ~ #3', '']
            ],
            wide: false
        },
        {
            key: 'persist', name: '원본 기록', kind: '원리', goal: 0,
            title: '원본 기록',
            body: 'PRIMARY는 #4를 기록했습니다. REPLICA는 아직 #3입니다.',
            hot: 1, records: { '1': ['#1 #2 #3 #4'] }, edges: [[0, 1]], visited: [1, 0],
            flow: '기록 #4',
            hud: [
                ['PRIMARY 로그', '#1 ~ #4', ''],
                ['대상', 'PRIMARY', ''],
                ['REPLICA 로그', '#1 ~ #3', 'warn']
            ],
            wide: false
        },
        {
            key: 'async', name: '비동기 응답', kind: '원리', goal: 1,
            title: '비동기 응답',
            body: '비동기는 복제 전에 성공 응답을 줄 수 있습니다.',
            hot: 0,
            records: { '0': ['commit OK'], '1': ['#1 #2 #3 #4'] },
            edges: [[1, 0]], visited: [1, 0], flow: 'commit OK',
            hud: [
                ['PRIMARY 로그', '#1 ~ #4', ''],
                ['대상', 'CLIENT', ''],
                ['REPLICA 로그', '#1 ~ #3 (복제 전 응답)', 'warn']
            ],
            wide: false
        },
        {
            key: 'lag', name: '복제 지연', kind: '원리', goal: 1,
            title: '복제 지연',
            body: '응답 뒤 PRIMARY 장애와 REPLICA 승격이 일어나면 #4가 유실될 수 있습니다.',
            hot: 2,
            records: { '0': ['commit OK'], '1': ['장애'], '2': ['승격: #1 #2 #3'] },
            edges: [], visited: [1, 0], flow: '장애',
            hud: [
                ['PRIMARY 로그', '장애', 'bad'],
                ['대상', 'REPLICA', ''],
                ['REPLICA 로그', '#1 ~ #3 으로 승격 · #4 유실', 'bad']
            ],
            wide: false
        },
        {
            key: 'sync', name: '동기 복제', kind: '원리', goal: 2,
            title: '동기 복제',
            body: '정상 상태의 동기 경로에서는 복제 기록과 ACK를 확인한 뒤 응답합니다.',
            hot: 2,
            records: { '0': ['commit OK'], '1': ['#1 #2 #3 #4'], '2': ['#1 #2 #3 #4'] },
            edges: [[1, 2], [2, 1]], visited: [1, 0, 2], flow: 'log #4 / ACK',
            hud: [
                ['PRIMARY 로그', '#1 ~ #4', ''],
                ['대상', 'REPLICA', ''],
                ['REPLICA 로그', '#1 ~ #4 · ACK', 'good']
            ],
            wide: false
        },
        {
            key: 'done', name: '속도와 안전', kind: '원리', goal: 2,
            title: '속도와 안전',
            body: '복제 전 응답은 빠르지만 장애 시 손실 위험이 있습니다. 동기는 확인을 기다립니다.',
            hot: 0,
            records: { '0': ['ACK 뒤 commit OK'], '1': ['#1 #2 #3 #4'], '2': ['#1 #2 #3 #4'] },
            edges: [[1, 0]], visited: [1, 0, 2], flow: 'commit OK',
            hud: [
                ['PRIMARY 로그', '#1 ~ #4', ''],
                ['대상', 'CLIENT', ''],
                ['REPLICA 로그', '#1 ~ #4', 'good']
            ],
            wide: true
        }
    ];

    var ROUTES = [
        [0, 1],
        [1, 0],
        [1, 2],
        [2, 1]
    ];

    var HW = 64, HH = 22, BODY = 30;

    /**
     * 가로로 놓인 상자 사이의 길을 그린다. 가는 길은 위쪽 줄, 돌아오는 길은 아래쪽 줄로 나눠
     * 서로 겹치지 않게 하고, 이번 단계의 길 위에는 오가는 내용을 적는다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구
     */
    function drawRoutes(svg, step, t, k) {
        var labeled = false;
        ROUTES.forEach(function (e) {
            var a = NODES[e[0]], b = NODES[e[1]];
            var dir = b[1] > a[1] ? 1 : -1;
            var active = step.edges.some(function (s) {
                return s[0] === e[0] && s[1] === e[1];
            });
            var progress = k.ez(k.seg(t, 0.08, 0.92));
            var y = a[2] + BODY / 2 - dir * 9;
            var x1 = a[1] + dir * (HW + 5), x2 = b[1] - dir * (HW + 5);
            k.link(svg, {
                x1: x1, y1: y, x2: x2, y2: y, tone: active ? 'accent' : 'calm',
                t: active ? progress : null,
                op: active ? 0.85 : 0.28, dash: active ? null : '5 5'
            });
            if (active && !labeled && t < 1) {
                labeled = true;
                k.text(svg, {
                    x: (x1 + x2) / 2, y: y - dir * 44, text: step.flow, size: 10,
                    bold: true, plate: true,
                    op: 1 - k.ez(k.seg(t, 0.82, 1))
                });
            }
        });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '데이터베이스 복제',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * 클라이언트, 프라이머리, 레플리카 상자와 쓰기가 오가는 길을 그린다.
         * 이번 단계에서 쓰기가 지나는 길은 진하게 이어지고, 각 상자 아래에 보관한 로그 번호가 적힌다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            drawRoutes(svg, step, t, k);
            NODES.forEach(function (node, i) {
                var x = node[1], y = node[2];
                var rows = step.records[i] || node[3];
                var hot = step.hot === i;
                var rise = hot ? 10 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                k.box(svg, {
                    cx: x, cy: y, hw: HW, hh: HH, body: BODY, tone: hot ? 'accent' : 'calm',
                    state: hot ? 'now' : (step.visited.indexOf(i) >= 0 ? 'done' : 'idle'),
                    rise: rise
                });
                k.text(svg, { x: x, y: y + 1 - rise, text: node[0], size: 11, bold: true });
                var changed = prev
                    && JSON.stringify(rows) !== JSON.stringify(prev.records[i] || node[3]);
                rows.forEach(function (str, row) {
                    var label = k.text(svg, {
                        x: x, y: y + 84 + row * 26, text: str, size: 10, plate: true
                    });
                    if (hot || changed) k.mark(label, 'label');
                });
            });
        }
    });
})();