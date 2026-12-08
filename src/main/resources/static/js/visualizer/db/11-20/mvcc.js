/**
 * MVCC — 2.5D 시각화
 *
 * 행 버전 v1 · v2 · v3 를 옆으로 늘어놓고 위에 읽기 스냅샷 A 를 둔다. UPDATE 가 이전 버전을 덮지 않고
 * 새 버전을 만드는 과정, 스냅샷이 자기 시점의 버전을 읽는 과정, VACUUM 이 오래된 버전을 회수하는 과정을 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HH = 20;
    var BODY = 24;

    var NODES = [
        { name: 'v1', x: -170, y: -40, hw: 52, rows: ['1000', 'xmin 100 | xmax 0'] },
        { name: 'v2', x: 0, y: -40, hw: 52, rows: [] },
        { name: 'v3', x: 170, y: -40, hw: 52, rows: [] },
        { name: '스냅샷 A', x: -170, y: -150, hw: 56, rows: ['v1을 읽음'], side: true }
    ];

    var GOALS = [
        '새 행 버전의 생성',
        '스냅샷이 읽을 버전 선택',
        '오래된 버전과 VACUUM'
    ];

    var STEPS = [
        {
            key: 'intro', name: '첫 버전', kind: '원리', goal: 0,
            title: '첫 버전',
            body: '트랜잭션 100이 값 1000인 v1을 생성하고 커밋합니다.',
            hot: 0, records: {}, edges: [], visited: [], flow: 'INSERT',
            hud: [
                ['현재 버전', 'v1 = 1000', ''],
                ['대상', 'v1', ''],
                ['스냅샷 A 가 읽는 값', '—', '']
            ],
            wide: true
        },
        {
            key: 'snapshot', name: '읽기 스냅샷', kind: '원리', goal: 0,
            title: '읽기 스냅샷',
            body: 'A가 이 시점의 스냅샷을 유지한다고 가정합니다.',
            hot: 3, records: {}, edges: [[3, 0]], visited: [0], flow: 'v1 고정',
            hud: [
                ['현재 버전', 'v1 = 1000', ''],
                ['대상', '스냅샷 A', ''],
                ['스냅샷 A 가 읽는 값', 'v1 = 1000', '']
            ]
        },
        {
            key: 'update', name: '새 버전 생성', kind: '원리', goal: 0,
            title: '새 버전 생성',
            body: '101의 UPDATE는 v1을 덮지 않고 500인 v2를 만듭니다.',
            hot: 1,
            records: { '0': ['1000', 'xmin 100 | xmax 101'], '1': ['500', 'xmin 101 | xmax 0'] },
            edges: [[0, 1]], visited: [0, 3], flow: 'UPDATE 500',
            hud: [
                ['현재 버전', 'v2 = 500', ''],
                ['대상', 'v2', ''],
                ['스냅샷 A 가 읽는 값', 'v1 = 1000', '']
            ]
        },
        {
            key: 'read', name: '이전 버전 읽기', kind: '원리', goal: 1,
            title: '이전 버전 읽기',
            body: '101이 커밋해도 고정된 A의 스냅샷은 v1을 읽습니다.',
            hot: 3,
            records: { '0': ['1000', 'xmin 100 | xmax 101'], '1': ['500', 'xmin 101 | xmax 0'] },
            edges: [[3, 0]], visited: [0, 3, 1], flow: 'v1 읽기',
            hud: [
                ['현재 버전', 'v2 = 500', ''],
                ['대상', '스냅샷 A', ''],
                ['스냅샷 A 가 읽는 값', 'v1 = 1000', 'good']
            ]
        },
        {
            key: 'update', name: '추가 수정', kind: '원리', goal: 1,
            title: '추가 수정',
            body: '102가 값 300인 v3를 만듭니다. 이전 버전은 아직 남아 있습니다.',
            hot: 2,
            records: { '0': ['1000 | 이전'], '1': ['500 | 이전'], '2': ['300 | 현재'] },
            edges: [[1, 2]], visited: [0, 3, 1], flow: 'UPDATE 300',
            hud: [
                ['현재 버전', 'v3 = 300', ''],
                ['대상', 'v3', ''],
                ['스냅샷 A 가 읽는 값', 'v1 = 1000', '']
            ]
        },
        {
            key: 'vacuum', name: '오래된 읽기 종료', kind: '원리', goal: 2,
            title: '오래된 읽기 종료',
            body: 'A가 종료되고 다른 스냅샷도 필요 없으면 VACUUM이 이전 버전을 회수합니다.',
            hot: 0,
            records: { '0': ['회수 가능'], '1': ['회수 가능'], '2': ['300 | 현재'], '3': ['종료'] },
            edges: [], visited: [0, 3, 1, 2], flow: 'VACUUM',
            hud: [
                ['현재 버전', 'v3 = 300', ''],
                ['대상', 'v1', ''],
                ['스냅샷 A 가 읽는 값', 'A 종료 → v1 · v2 회수 가능', '']
            ]
        },
        {
            key: 'done', name: '버전 유지 비용', kind: '원리', goal: 2,
            title: '버전 유지 비용',
            body: '읽기와 쓰기의 충돌을 줄이는 대신 이전 버전 공간과 정리가 필요합니다. 쓰기끼리 충돌은 남습니다.',
            hot: 2,
            records: { '0': ['재사용 공간'], '1': ['재사용 공간'], '2': ['300 | 현재'], '3': ['종료'] },
            edges: [], visited: [0, 3, 1, 2], flow: '현재 v3',
            hud: [
                ['현재 버전', 'v3 = 300', ''],
                ['대상', 'v3', ''],
                ['스냅샷 A 가 읽는 값', '이전 버전 자리는 재사용', '']
            ],
            wide: true
        }
    ];

    var ROUTES = [
        [3, 0],
        [0, 1],
        [1, 2]
    ];

    STEPS.forEach(function (s) {
        s.focus = '-268 -195 536 330';
    });

    /**
     * 칸에 적을 글을 한 줄에 하나씩 나눈다. ' | ' 로 이어 둔 글은 줄을 바꾼다.
     *
     * @param rows 칸에 적을 글 목록
     * @returns 한 줄씩 나눈 글 목록
     */
    function splitRows(rows) {
        var out = [];
        rows.forEach(function (r) {
            out = out.concat(r.split(' | '));
        });
        return out;
    }

    /**
     * 두 블록을 잇는 선의 양 끝. 세로로 놓인 쌍은 위에서 아래로, 가로로 놓인 쌍은 옆면 사이를 잇는다.
     *
     * @param a 시작 블록
     * @param b 도착 블록
     * @returns 선의 양 끝 { x1, y1, x2, y2, vertical }
     */
    function routeEnds(a, b) {
        if (a.x === b.x) {
            return { x1: a.x, y1: a.y + HH + BODY + 4, x2: b.x, y2: b.y - HH - 4, vertical: true };
        }
        return {
            x1: a.x + a.hw + 4, y1: a.y + BODY / 2, x2: b.x - b.hw - 4, y2: b.y + BODY / 2,
            vertical: false
        };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'MVCC',
        pad: 16,
        aspect: 1.4,
        minW: 440,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * 행 버전 v1 · v2 · v3 를 입체 블록으로 놓고 아래에 값과 xmin · xmax 를 적는다. 스냅샷 A 는 v1 위에 두고
         * 새 버전이 생기는 길과 스냅샷이 버전을 읽는 길을 화살표로 잇는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            ROUTES.forEach(function (route) {
                var active = JSON.stringify(step.edges).indexOf(JSON.stringify(route)) >= 0;
                var e = routeEnds(NODES[route[0]], NODES[route[1]]);
                var progress = k.ez(k.seg(t, 0.08, 0.92));
                k.link(svg, {
                    x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, head: 9,
                    tone: active ? 'accent' : 'calm',
                    t: active ? progress : null, op: active ? 0.85 : 0.25,
                    dash: active ? null : '5 5'
                });
                if (!active || t >= 1) return;
                var mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2;
                k.text(svg, {
                    x: e.vertical ? mx + 12 : mx, y: e.vertical ? my : e.y1 - HH - BODY - 8,
                    text: step.flow,
                    size: 10, bold: true, plate: true, anchor: e.vertical ? 'start' : 'middle',
                    op: 1 - k.ez(k.seg(t, 0.82, 1))
                });
            });

            NODES.forEach(function (node, i) {
                var hot = step.hot === i;
                var rise = hot ? 10 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                var rows = splitRows(step.records[i] || node.rows);
                var before = prev ? splitRows(prev.records[i] || node.rows) : null;
                k.box(svg, {
                    cx: node.x, cy: node.y, hw: node.hw, hh: HH, body: BODY, rise: rise,
                    tone: hot ? 'accent' : 'calm',
                    state: hot ? 'now' : (step.visited.indexOf(i) >= 0 ? 'done' : 'idle')
                });
                k.text(svg, {
                    x: node.x, y: node.y + 3 - rise, text: node.name, size: 12, bold: true
                });
                rows.forEach(function (row, r) {
                    var label = k.text(svg, {
                        x: node.side ? node.x + node.hw + 14 : node.x,
                        y: node.side ? node.y + 6 + r * k.u(22) : node.y + HH + BODY + k.u(32)
                            + r * k.u(22),
                        text: row, size: 10, bold: r === 0 && !node.side, plate: true,
                        anchor: node.side ? 'start' : 'middle'
                    });
                    if (hot || (before && before[r] !== row)) k.mark(label, 'label');
                });
            });
        }
    });
})();