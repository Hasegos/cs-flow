/**
 * NoSQL 데이터 모델 — 2.5D 시각화
 *
 * 같은 사용자와 주문 데이터를 세 모델로 담는다. Key-Value 는 해시로 칸을 찾고, Document 는 한 문서에
 * 중첩하며, Graph 는 관계 선을 타고 간다. 좁은 화면에서도 읽히게 단계마다 그 모델의 판 하나만 그린다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var APP = { cx: 0, cy: -82, hw: 32, hh: 17, body: 14 };
    var BKT = [-135, -45, 45, 135];
    var BKT_Y = 18;
    var BKT_HW = 42, BKT_HH = 18, BKT_BODY = 14;
    var DOC_Y = -42;

    var SUBS = [
        {
            id: 'doc.user', cx: -125, name: '기본 정보', tone: 'accent',
            lines: ['name: Alice', 'grade: VIP']
        },
        {
            id: 'doc.orders', cx: 0, name: '주문 배열', tone: 'ok',
            lines: ['{ item: Book }', '{ item: Pen }']
        },
        { id: 'doc.addr', cx: 125, name: '배송지', tone: 'calm', lines: ['city: Seoul'] }
    ];

    var NODES = {
        alice: { x: -138, y: -32, name: 'Alice' },
        order: { x: -138, y: 82, name: 'Order#1' },
        book: { x: 20, y: 82, name: 'Book' },
        bob: { x: 8, y: -72, name: 'Bob' },
        carol: { x: 8, y: 8, name: 'Carol' },
        dave: { x: 140, y: -72, name: 'Dave' },
        eve: { x: 140, y: 8, name: 'Eve' }
    };

    var EDGES = [
        ['alice', 'order', 'ORDERED', 'ord', [-128, 40, 'start']],
        ['order', 'book', 'CONTAINS', 'ord', [-59, 75, 'middle']],
        ['alice', 'bob', 'FRIEND', 'fr', [-76, -60, 'end']],
        ['alice', 'carol', 'FRIEND', 'fr', [-38, 22, 'end']],
        ['bob', 'dave', 'FRIEND', 'fr2', [74, -80, 'middle']],
        ['carol', 'eve', 'FRIEND', 'fr2', [74, 28, 'middle']]
    ];

    var NODE_HW = 38, NODE_HH = 17, NODE_BODY = 12;
    var FULL = '-1000 -1000 2000 2000';

    var GOALS = [
        'Key-Value 는 키로 값 하나를 바로 찾지만 관계는 앱이 맞춘다는 것',
        'Document 는 관련 데이터를 한 문서에 중첩해 한 번에 읽는다는 것',
        'Graph 는 관계를 저장해 여러 단계를 타고 들어가기 좋다는 것',
        '데이터 모양과 질의에 맞춰 모델을 고른다는 것'
    ];

    var STEPS = [
        {
            key: 'intro', name: '세 가지 모델', kind: '원리', goal: 0,
            title: '같은 데이터를 세 모델로 담아 봅니다',
            body: '사용자 Alice 와 그 주문을 <code>Key-Value</code>, <code>Document</code>, '
                + '<code>Graph</code> 로 각각 저장합니다. 먼저 Key-Value 는 키 하나로 값 하나를 저장하고, 키를 해시해 값이 놓일 '
                + '칸(버킷)을 정합니다.',
            now: ['kv.app'], view: 'kv', put: [],
            hud: [
                ['모델', 'Key-Value', ''],
                ['버킷', '4 칸', ''],
                ['저장된 키', '0 개', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: 'NoSQL 은 한 가지가 아니라 데이터를 담는 모양이 다른 여러 모델의 묶음입니다.'
            },
            wide: true
        },
        {
            key: 'kvput', name: 'KV 저장', kind: '원리', goal: 0,
            title: '키를 해시해 버킷에 넣습니다',
            body: '<code>user:1001</code> 을 해시하면 버킷 2, 주문 내역 <code>orders:1001</code> 은 버킷 0 입니다. '
                + '사용자와 주문은 보통 서로 다른 키로 따로 저장합니다.',
            now: ['kv.b2', 'kv.b0'], view: 'kv',
            put: [[2, 'user:1001', 'Alice · VIP'], [0, 'orders:1001', '#1, #2']],
            hash: true,
            hud: [
                ['모델', 'Key-Value', ''],
                ['버킷', '4 칸', ''],
                ['저장된 키', '2 개', 'good']
            ],
            deltas: [
                ['+', 'user:1001 → 버킷 2'],
                ['+', 'orders:1001 → 버킷 0']
            ],
            focus: FULL
        },
        {
            key: 'kvjoin', name: 'KV 조회', kind: '트레이드오프', goal: 0,
            title: '둘을 보려면 앱이 직접 합칩니다',
            body: '키로 버킷을 바로 찾아가니 한 번 읽는 것은 빠릅니다. 그러나 사용자와 주문을 함께 보려면 '
                + '<code>두 키를 각각 조회</code> 해서 애플리케이션이 직접 조합해야 합니다.',
            now: ['kv.app'], view: 'kv',
            put: [[2, 'user:1001', 'Alice · VIP'], [0, 'orders:1001', '#1, #2']],
            reads: 2,
            hud: [
                ['모델', 'Key-Value', ''],
                ['읽기', '2 번', 'warn'],
                ['관계 표현', '앱이 처리', 'warn']
            ],
            deltas: [
                ['+', 'GET 두 번'],
                ['-', '조합은 애플리케이션의 몫']
            ],
            focus: FULL
        },
        {
            key: 'doc', name: 'Document', kind: '원리', goal: 1,
            title: '문서 하나에 중첩해서 담습니다',
            body: '<code>Document</code> 저장소는 관련 데이터를 JSON 문서 하나에 중첩합니다. 사용자 정보, 주문 배열, '
                + '배송지 객체가 한 덩어리라 문서 하나만 읽으면 조인 없이 한 번에 옵니다.',
            now: ['doc.user', 'doc.orders', 'doc.addr'],
            view: 'doc', docRead: true,
            hud: [
                ['모델', 'Document', ''],
                ['읽기', '1 번', 'good'],
                ['조인', '필요 없음', 'good']
            ],
            deltas: [
                ['+', '주문이 문서 안 배열로 들어감'],
                ['+', '배송지가 문서 안 객체로 들어감']
            ],
            focus: FULL
        },
        {
            key: 'docq', name: '문서 검색', kind: '원리', goal: 1,
            title: '문서 안의 필드로도 찾습니다',
            body: '중첩된 필드로도 조회할 수 있습니다. 주문 항목이 Book 인 문서를 찾는 질의입니다. '
                + '다만 문서가 너무 커지거나 중첩이 깊어지면 오히려 다루기 어려워집니다.',
            now: ['doc.user', 'doc.orders', 'doc.addr'],
            view: 'doc', docHit: true,
            hud: [
                ['모델', 'Document', ''],
                ['조건', 'orders.item = Book', 'good'],
                ['주의', '문서가 커지면 부담', 'warn']
            ],
            deltas: [
                ['+', 'find({ "orders.item": "Book" })']
            ],
            focus: FULL
        },
        {
            key: 'graph', name: 'Graph', kind: '원리', goal: 2,
            title: '데이터는 노드, 관계는 선입니다',
            body: '<code>Graph</code> 저장소는 Alice 와 주문, 상품을 노드로 두고 <code>ORDERED</code>, '
                + '<code>CONTAINS</code> 같은 관계(엣지) 로 잇습니다. 관계 자체가 데이터의 일부입니다.',
            now: ['g.alice', 'g.order', 'g.book'], view: 'graph', hop: 0,
            nodes: ['alice', 'order', 'book'],
            hud: [
                ['모델', 'Graph', ''],
                ['노드', '3 개', ''],
                ['관계', '2 개', 'good']
            ],
            deltas: [
                ['+', 'Alice, Order#1, Book 노드'],
                ['+', 'ORDERED, CONTAINS 관계']
            ],
            focus: FULL
        },
        {
            key: 'hop1', name: '친구 찾기', kind: '원리', goal: 2,
            title: '선 한 번 따라가면 친구',
            body: '친구 관계도 같은 방식으로 이어 붙입니다. Alice 에서 <code>FRIEND</code> 선을 한 단계 따라가면 '
                + 'Bob 과 Carol 이 나옵니다. 관계가 늘어도 구조를 바꾸지 않습니다.',
            now: ['g.alice', 'g.bob', 'g.carol'], view: 'graph', hop: 1,
            nodes: ['alice', 'order', 'book', 'bob', 'carol', 'dave', 'eve'],
            hud: [
                ['모델', 'Graph', ''],
                ['따라간 단계', '1 단계', 'good'],
                ['찾은 사람', 'Bob, Carol', 'good']
            ],
            deltas: [
                ['+', 'Alice → Bob, Carol']
            ],
            focus: FULL
        },
        {
            key: 'hop2', name: '정리', kind: '트레이드오프', goal: 3,
            title: '한 단계 더 — 친구의 친구',
            body: '선을 한 단계 더 따라가면 Dave 와 Eve 가 나옵니다. <code>JOIN</code> 없이 선을 따라가기만 합니다. '
                + '단순 조회는 Key-Value, 한 덩어리 읽기는 Document, 관계 탐색은 Graph 가 강합니다.',
            now: ['g.dave', 'g.eve'], view: 'graph', hop: 2,
            nodes: ['alice', 'order', 'book', 'bob', 'carol', 'dave', 'eve'],
            hud: [
                ['모델', 'Graph', ''],
                ['따라간 단계', '2 단계', 'good'],
                ['찾은 사람', 'Dave, Eve', 'good']
            ],
            deltas: [
                ['+', '친구의 친구: Dave, Eve']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '질의가 키 하나, 문서 하나, 관계 탐색 중 어느 쪽에 가까운지로 모델을 고릅니다.'
            },
            wide: true
        }
    ];

    /**
     * 블록이 이 단계에서 어떤 상태인지 정한다. 이번 단계의 주인공이면 now,
     * 앞 단계에서 주인공이었으면 done, 아니면 idle.
     *
     * @param step 지금 단계
     * @param id 블록 이름
     * @returns now · done · idle
     */
    function stateOf(step, id) {
        if (step.now.indexOf(id) >= 0) return 'now';
        for (var i = 0; i < STEPS.indexOf(step); i++) {
            if (STEPS[i].now.indexOf(id) >= 0) return 'done';
        }
        return 'idle';
    }

    /**
     * 노드 블록의 눈에 보이는 가운데 좌표. 블록 두께의 절반만큼 아래다.
     *
     * @param id 노드 이름
     * @returns 좌표 [x, y]
     */
    function center(id) {
        return [NODES[id].x, NODES[id].y + NODE_BODY / 2];
    }

    /**
     * 두 노드 사이 선의 양 끝을 블록 가장자리로 줄인 좌표.
     *
     * @param a 시작 노드 이름
     * @param b 끝 노드 이름
     * @returns [x1, y1, x2, y2]
     */
    function trim(a, b) {
        var p = center(a), q = center(b);
        var dx = q[0] - p[0], dy = q[1] - p[1];
        var len = Math.sqrt(dx * dx + dy * dy);
        var ux = dx / len, uy = dy / len;
        var hv = NODE_HH + NODE_BODY / 2 + 2;
        var r = 1 / Math.sqrt(Math.pow(ux / NODE_HW, 2) + Math.pow(uy / hv, 2)) + 3;
        return [p[0] + ux * r, p[1] + uy * r, q[0] - ux * r, q[1] - uy * r];
    }

    /**
     * 판 왼쪽 위에 모델 이름을 적는다.
     *
     * @param svg 그릴 SVG 루트
     * @param label 모델 이름
     * @param tone 톤
     * @param k 그리기 도구
     */
    function heading(svg, label, tone, k) {
        k.text(svg, {
            x: -180, y: -125, text: label, size: 10.5, bold: true, tone: tone, anchor: 'start'
        });
    }

    /**
     * Key-Value 판. 앱, 해시 선, 버킷 네 칸과 칸에 담긴 키와 값을 그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param fade 새로 나타나는 것의 투명도
     * @param k 그리기 도구
     */
    function drawKv(svg, step, prev, fade, k) {
        var appBottom = APP.cy + APP.hh + APP.body;
        var bktTop = BKT_Y - BKT_HH;
        heading(svg, 'Key-Value', 'accent', k);

        if (step.hash || step.reads) {
            step.put.forEach(function (p) {
                var x = BKT[p[0]];
                k.link(svg, {
                    x1: step.reads ? x : 0, y1: step.reads ? bktTop : appBottom + 2,
                    x2: step.reads ? 0 : x, y2: step.reads ? appBottom + 4 : bktTop - 2,
                    tone: step.reads ? 'ok' : 'accent', w: 2.4, op: 0.9 * fade
                });
            });
        }

        k.box(svg, {
            cx: APP.cx, cy: APP.cy, hw: APP.hw, hh: APP.hh, body: APP.body, tone: 'accent',
            state: stateOf(step, 'kv.app')
        });
        k.text(svg, { x: APP.cx, y: APP.cy + 3, text: '앱', size: 10.5, bold: true });

        var oldPut = prev && prev.put ? prev.put.length : 0;
        BKT.forEach(function (x, i) {
            var put = step.put.filter(function (p) {
                return p[0] === i;
            })[0];
            k.box(svg, {
                cx: x, cy: BKT_Y, hw: BKT_HW, hh: BKT_HH, body: BKT_BODY, tone: put ? 'ok' : 'calm',
                state: stateOf(step, 'kv.b' + i)
            });
            k.text(svg, { x: x, y: BKT_Y + 3, text: '버킷 ' + i, size: 9.5, bold: true });
            if (!put) return;
            var op = oldPut === 0 ? fade : 1;
            k.text(svg, { x: x, y: BKT_Y + 62, text: put[1], size: 10, bold: true, op: op });
            k.text(svg, { x: x, y: BKT_Y + 80, text: put[2], size: 9.5, op: op });
            if (step.hash) {
                k.text(svg, {
                    x: x < 0 ? -72 : 40, y: -32, text: 'hash = ' + i, size: 9.5, tone: 'accent',
                    op: op,
                    anchor: x < 0 ? 'end' : 'start'
                });
            }
        });

        if (step.reads) {
            var rd = k.text(svg, {
                x: 0, y: 128, text: '읽기 2번 + 앱이 조합', size: 10, bold: true, tone: 'warn'
            });
            k.mark(rd, 'label');
        }
    }

    /**
     * Document 판. 문서 틀 안에 중첩된 블록 셋과 그 필드를 그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계
     * @param fade 새로 나타나는 것의 투명도
     * @param k 그리기 도구
     */
    function drawDoc(svg, step, prev, fade, k) {
        var op = prev && prev.view === 'doc' ? 1 : fade;
        heading(svg, 'Document — 문서 하나에 중첩', 'ok', k);
        k.cell(svg, { x: -182, y: -98, w: 364, h: 176, r: 10, tone: 'calm', state: 'idle' });

        SUBS.forEach(function (s) {
            var hit = step.docHit && s.id === 'doc.orders';
            k.box(svg, {
                cx: s.cx, cy: DOC_Y, hw: 52, hh: 19, body: 14, tone: hit ? 'warn' : s.tone,
                state: stateOf(step, s.id)
            });
            k.text(svg, { x: s.cx, y: DOC_Y + 3, text: s.name, size: 9.5, bold: true });
            s.lines.forEach(function (ln, i) {
                k.text(svg, {
                    x: s.cx, y: DOC_Y + 62 + i * 22, text: ln, size: 9.5,
                    bold: hit && i === 0, tone: hit && i === 0 ? 'warn' : undefined, op: op
                });
            });
        });

        if (step.docRead) {
            k.text(svg, {
                x: 0, y: 108, text: '읽기 1번 — 조인 없이 한 번에', size: 10, bold: true, tone: 'ok'
            });
        }
        if (step.docHit) {
            var q = k.text(svg, {
                x: 0, y: 108, text: 'find({ "orders.item": "Book" })', size: 10, bold: true,
                tone: 'warn'
            });
            k.mark(q, 'label');
        }
    }

    /**
     * Graph 판. 관계 선을 먼저 깔고 선 옆에 관계 이름, 그 위에 노드를 그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계
     * @param fade 새로 나타나는 것의 투명도
     * @param k 그리기 도구
     */
    function drawGraph(svg, step, prev, fade, k) {
        var pn = (prev && prev.nodes) || [];
        var shown = EDGES.filter(function (e) {
            return step.nodes.indexOf(e[0]) >= 0 && step.nodes.indexOf(e[1]) >= 0;
        });
        heading(svg, 'Graph', 'accent', k);

        shown.forEach(function (e) {
            var hot = (e[3] === 'fr' && step.hop >= 1) || (e[3] === 'fr2' && step.hop >= 2);
            var fresh = pn.indexOf(e[0]) < 0 || pn.indexOf(e[1]) < 0;
            var l = trim(e[0], e[1]);
            k.link(svg, {
                x1: l[0], y1: l[1], x2: l[2], y2: l[3], arrow: 'none', w: hot ? 3 : 2.2,
                tone: hot ? (e[3] === 'fr' ? 'warn' : 'ok') : 'calm',
                op: (hot ? 0.95 : 0.7) * (fresh ? fade : 1)
            });
            var at = e[4];
            k.text(svg, {
                x: at[0], y: at[1], text: e[2], size: 9, anchor: at[2], tone: 'calm',
                op: fresh ? fade : 1
            });
        });

        Object.keys(NODES).forEach(function (id) {
            if (step.nodes.indexOf(id) < 0) return;
            var n = NODES[id];
            var tone = 'calm';
            if (id === 'alice') tone = 'accent';
            else if (id === 'order' || id === 'book') tone = 'ok';
            else if (id === 'bob' || id === 'carol') tone = step.hop >= 1 ? 'warn' : 'calm';
            else if (step.hop >= 2) tone = 'ok';
            k.box(svg, {
                cx: n.x, cy: n.y, hw: NODE_HW, hh: NODE_HH, body: NODE_BODY, tone: tone,
                state: stateOf(step, 'g.' + id)
            });
            k.text(svg, { x: n.x, y: n.y + 3, text: n.name, size: 9.5, bold: true });
        });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'NoSQL 데이터 모델',
        pad: 8,
        aspect: 1.25,
        minW: 370,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '앱 · 사용자 정보' },
            { tone: 'ok', text: '주문 · 읽은 결과' },
            { tone: 'warn', text: '따라간 관계' }
        ],

        /**
         * 단계의 모델 판 하나를 그린다. Key-Value 는 앱과 버킷 네 칸, Document 는 중첩된 문서 틀,
         * Graph 는 노드와 관계 선이다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var fade = k.ez(k.seg(t, 0.2, 0.8));
            if (step.view === 'kv') drawKv(svg, step, prev, fade, k);
            else if (step.view === 'doc') drawDoc(svg, step, prev, fade, k);
            else drawGraph(svg, step, prev, fade, k);
        }
    });
})();