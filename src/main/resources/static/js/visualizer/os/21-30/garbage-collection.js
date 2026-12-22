/**
 * 가비지 컬렉션 — 2.5D 시각화
 *
 * 위에는 Eden · Survivor · Old 칸 사이를 객체 원이 옮겨 다니는 모습을, 아래에는 GC마다 훑는 객체 수를
 * 그래프로 보여 준다. 루트에서 닿는 객체만 살리는 표시, 산 객체만 복사하는 minor GC, 나이가 차면 Old로
 * 올리는 승격, Old가 찼을 때의 Full GC까지 파이썬 예제와 같은 규칙으로 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var EDEN_N = 8,
        OLD_N = 6,
        EDEN_X = -145,
        SURV_X = -10,
        OLD_X = 70,
        DX = 26,
        RADIUS = 10;
    var ROW_Y = [-92, -66];
    var ROOT = { x: -106, y: -4, r: 12 };
    var HEAD_Y = -108,
        AGE_Y = -124,
        BASE_Y = -48,
        CAP_Y = -37,
        NOTE_Y = 26,
        GRAPH_TITLE_Y = 56,
        LEGEND_Y = 74,
        GRAPH_BASE = 200,
        UNIT = 7;

    var COST = [
        { heap: 8, kept: 2 },
        { heap: 10, kept: 4 },
        { heap: 12, kept: 4 },
        { heap: 14, kept: 4 }
    ];
    var REVEAL = [0, 0, 1, 1, 2, 4, 4, 4];

    /**
     * 번호가 a부터 b까지인 배열을 만든다.
     *
     * @param a 시작 번호
     * @param b 끝 번호
     * @returns 번호 배열
     */
    function range(a, b) {
        var out = [], i;
        for (i = a; i <= b; i++) out.push(i);
        return out;
    }

    /**
     * 번호가 목록에 있으면 산 객체, 없으면 쓰레기로 보는 판정 함수를 만든다.
     *
     * @param ids 산 객체 번호 목록
     * @returns 번호를 받아 'live' 또는 'dead'를 돌려주는 함수
     */
    function liveIf(ids) {
        return function (id) {
            return ids.indexOf(id) >= 0 ? 'live' : 'dead';
        };
    }

    /**
     * 한 영역에 놓인 객체들을 만든다. Eden은 번호로 칸이 정해지고 나머지는 담긴 순서로 정해진다.
     *
     * @param region eden · surv · old
     * @param ids 객체 번호 배열
     * @param st 상태 문자열(unk · live · dead) 또는 번호로 상태를 돌려주는 함수
     * @returns 객체 배열
     */
    function group(region, ids, st) {
        return ids.map(function (id, i) {
            return {
                id: id,
                region: region,
                slot: region === 'eden' ? (id - 1) % EDEN_N : i,
                st: typeof st === 'function' ? st(id) : st
            };
        });
    }

    var AFTER_FULL = group('surv', [28, 32], 'live').concat(group('old', [16, 20, 24], 'live'));

    var STATES = {
        alloc: group('eden', range(1, 8), 'unk'),
        mark: group('eden', range(1, 8), liveIf([4, 8])),
        minor: group('surv', [4, 8], 'live'),
        aging: group('eden', range(9, 16), liveIf([12, 16])).concat(group('surv', [4, 8], 'live')),
        promote: group('surv', [12, 16], 'live').concat(group('old', [4, 8], 'live')),
        oldfull: group('surv', [28, 32], 'live').concat(
            group('old', [4, 8, 12, 16, 20, 24], liveIf([16, 20, 24]))
        ),
        full: AFTER_FULL,
        summary: AFTER_FULL
    };

    var GOALS = [
        '살아 있는 객체를 가려내는 법',
        'Young 영역을 청소하는 minor GC',
        'Old의 Full GC와 세대로 나누는 이유'
    ];

    var STEPS = [
        {
            key: 'alloc', name: '할당', kind: '원리', goal: 0,
            title: 'Eden에 쌓이는 새 객체',
            body: '새로 만든 객체는 먼저 Eden에 쌓입니다. 이 예에서는 8개를 할당해 Eden이 가득 찼습니다. '
                + '대부분의 객체는 만들어지고 얼마 지나지 않아 쓸모가 없어집니다. 이 사실을 이용해 '
                + '힙을 나이로 나눕니다.',
            note: 'Eden이 가득 차면 GC가 시작된다', age: '', roots: false,
            hud: [['Eden', '8 / 8', 'warn'], ['Survivor', '0개', ''], ['Old', '0 / 6', '']]
        },
        {
            key: 'mark', name: '도달 가능성', kind: '원리', goal: 0,
            title: '루트에서 닿는 객체만 산다',
            body: 'GC는 루트(스택의 지역 변수, 정적 변수 같은 시작점)에서 참조를 따라 닿는 객체를 살아 '
                + '있다고 표시합니다. 닿지 못하는 객체는 아무도 쓸 수 없으니 쓰레기입니다. 이 예에서는 '
                + '4번과 8번만 닿고 나머지 6개는 쓰레기입니다.',
            note: '닿는 것은 살리고 닿지 않는 것은 쓰레기', age: '', roots: true,
            hud: [['산 객체', '2개', 'good'], ['쓰레기', '6개', 'bad'], ['표시 방법', '루트에서 참조', '']]
        },
        {
            key: 'minor', name: '복사', kind: '원리', goal: 1,
            title: 'minor GC: 산 것만 옮긴다',
            body: 'Young 영역(Eden과 Survivor)을 청소하는 일을 minor GC라고 합니다. 산 객체만 Survivor로 '
                + '복사하고 나이를 1로 매깁니다. Eden은 통째로 비워지니 쓰레기 6개를 하나씩 처리할 '
                + '필요가 없습니다. 비용은 쓰레기가 아니라 산 객체의 수를 따릅니다.',
            note: '산 2개만 복사하고 Eden은 통째로 비운다', age: '나이 1', roots: false,
            hud: [['복사한 객체', '2개', ''], ['회수', '6개', 'good'], ['Eden', '0 / 8', 'good']]
        },
        {
            key: 'aging', name: '나이 올리기', kind: '원리', goal: 1,
            title: '두 번째 minor GC',
            body: 'Eden이 다시 차서 두 번째 청소가 일어납니다. Survivor에 있던 4번과 8번은 이번에도 '
                + '살아남아 나이가 2가 됩니다. 나이가 임계값(이 예에서는 2)에 닿으면 Old로 올라갑니다. '
                + '새 객체 가운데에는 12번과 16번만 살아 있습니다.',
            note: '살아남을 때마다 나이가 1 오른다', age: '나이 1 → 2', roots: false,
            hud: [['나이 임계값', '2', ''], ['Survivor', '2개', ''], ['Eden', '8 / 8', 'warn']]
        },
        {
            key: 'promote', name: '승격', kind: '원리', goal: 1,
            title: 'Old로 승격',
            body: '나이가 임계값에 닿은 4번과 8번이 Old로 옮겨지고, 12번과 16번은 Survivor에서 나이 1이 '
                + '됩니다. 오래 사는 객체는 Old에 모이고 Eden과 Survivor는 짧게 사는 객체를 계속 '
                + '청소합니다. HotSpot에서 이 임계값은 최대 15입니다.',
            note: '오래 산 객체는 Old로 올라간다', age: '나이 1', roots: false,
            hud: [['Old', '2 / 6', ''], ['Survivor', '2개', ''], ['GC', '2회', '']]
        },
        {
            key: 'oldfull', name: 'Old가 찬다', kind: '함정', goal: 2,
            title: 'Old가 가득 찬다',
            body: '두 번 더 청소하면 Old에 6개가 쌓여 가득 찹니다. 그 사이 프로그램이 4 · 8 · 12번의 '
                + '참조를 끊어 이들은 쓰레기가 됐지만, minor GC는 Old를 청소하지 않아서 자리를 차지한 '
                + '채 남아 있습니다.',
            note: 'Old는 minor GC가 청소하지 않는다', age: '나이 1', roots: false,
            hud: [['Old', '6 / 6', 'bad'], ['쓰레기', '3개', 'bad'], ['GC', '4회', '']]
        },
        {
            key: 'full', name: 'Full GC', kind: '트레이드오프', goal: 2,
            title: 'Full GC: 전체를 훑고 정리',
            body: 'Old가 차면 힙 전체를 대상으로 Full GC가 일어납니다. 루트에서 닿는 객체를 모두 표시하고, '
                + '닿지 않는 4 · 8 · 12번을 지운 뒤 산 객체를 한쪽으로 모아 빈틈을 없앱니다(압축). '
                + 'Old를 모두 훑기 때문에 minor GC보다 훨씬 오래 걸리고, 수집기에 따라 그동안 프로그램이 '
                + '멈춥니다.',
            note: '쓰레기를 지우고 산 객체를 한쪽으로 모은다', age: '나이 1', roots: false,
            hud: [['Old', '3 / 6', 'good'], ['지운 객체', '3개', ''], ['비용', '힙 전체', 'warn']]
        },
        {
            key: 'summary', name: '비용 비교', kind: '트레이드오프', goal: 2,
            title: '왜 세대로 나눌까',
            body: 'minor GC가 복사한 객체는 2 · 4 · 4 · 4개로, 힙에 있던 객체 8 · 10 · 12 · 14개를 매번 '
                + '전부 훑는 것보다 훨씬 적습니다. 대부분의 객체가 일찍 죽는다는 가설(weak generational '
                + 'hypothesis) 덕분입니다. 대신 Old가 차면 Full GC의 비용을 치릅니다.',
            note: '비용은 힙 크기가 아니라 산 객체 수를 따른다', age: '나이 1', roots: false,
            hud: [['minor 복사 합', '14개', 'good'], ['힙 전체 합', '44개', 'warn'], ['대가', 'Full GC', '']]
        }
    ];

    /**
     * 영역과 칸 번호를 화면 좌표로 바꾼다. 칸은 위에서 아래로, 왼쪽에서 오른쪽으로 채운다.
     *
     * @param region eden · surv · old
     * @param slot 칸 번호
     * @returns 중심 좌표 { x, y }
     */
    function pos(region, slot) {
        var x0 = region === 'eden' ? EDEN_X : region === 'surv' ? SURV_X : OLD_X;
        return { x: x0 + Math.floor(slot / 2) * DX, y: ROW_Y[slot % 2] };
    }

    /**
     * 상태 목록에서 번호가 같은 객체를 찾는다.
     *
     * @param list 객체 배열 (없으면 null)
     * @param id 찾을 번호
     * @returns 찾은 객체 (없으면 null)
     */
    function find(list, id) {
        var i;
        if (!list) return null;
        for (i = 0; i < list.length; i++) {
            if (list[i].id === id) return list[i];
        }
        return null;
    }

    /**
     * 객체 원 하나와 번호를 그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param k 그리기 도구
     * @param o 객체
     * @param x 중심 가로 좌표
     * @param y 중심 세로 좌표
     * @param op 투명도
     */
    function drawObject(svg, k, o, x, y, op) {
        var dead = o.st === 'dead';
        if (op <= 0.01) return;
        k.circle(svg, {
            cx: x, cy: y, r: RADIUS, w: 2, op: dead ? op * 0.55 : op,
            tone: o.st === 'live' ? 'ok' : dead ? 'bad' : 'calm'
        });
        k.text(svg, {
            x: x, y: y + 3, text: String(o.id), size: 9, bold: !dead, dim: dead, op: op
        });
    }

    /**
     * 영역의 빈 칸 윤곽과 이름을 그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param k 그리기 도구
     * @param region eden · surv · old
     * @param count 칸 수
     * @param name 영역 이름
     */
    function drawRegion(svg, k, region, count, name) {
        var i, p;
        for (i = 0; i < count; i++) {
            p = pos(region, i);
            k.circle(svg, { cx: p.x, cy: p.y, r: RADIUS, tone: 'calm', w: 1, op: 0.18 });
        }
        p = pos(region, 0);
        k.text(svg, {
            x: p.x + (Math.ceil(count / 2) - 1) * DX * 0.5, y: HEAD_Y, text: name, size: 10,
            bold: true
        });
    }

    /**
     * 아래 그래프: GC마다 힙 전체를 훑을 때의 객체 수와 minor GC가 복사한 객체 수를 막대로 그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구
     * @param idx 지금 단계 번호
     */
    function drawGraph(svg, step, prev, t, k, idx) {
        var i, gx, e, was = prev ? REVEAL[idx - 1] : REVEAL[idx], now = REVEAL[idx];
        k.text(svg, { x: 0, y: GRAPH_TITLE_Y, text: 'GC마다 훑는 객체 수', size: 10, bold: true });
        k.text(svg, {
            x: -10, y: LEGEND_Y, text: '힙 전체를 훑으면', size: 9, anchor: 'end', tone: 'calm', bold: true
        });
        k.text(svg, {
            x: 10, y: LEGEND_Y, text: 'minor GC가 복사', size: 9, anchor: 'start', tone: 'ok',
            bold: true
        });
        k.line(svg, { x1: -130, y1: GRAPH_BASE + 2, x2: 130, y2: GRAPH_BASE + 2, w: 1.5, op: 0.6 });
        for (i = 0; i < COST.length; i++) {
            gx = -90 + i * 60;
            k.text(svg, {
                x: gx, y: GRAPH_BASE + 15, text: 'GC ' + (i + 1), size: 9, bold: i < now,
                dim: i >= now
            });
            if (i >= now) continue;
            e = i >= was && prev ? k.ez(k.seg(t, 0.2, 0.9)) : 1;
            k.line(svg, {
                x1: gx - 11, y1: GRAPH_BASE, x2: gx - 11, y2: GRAPH_BASE - COST[i].heap * UNIT * e,
                w: 16, tone: 'calm', op: 0.85
            });
            k.line(svg, {
                x1: gx + 11, y1: GRAPH_BASE, x2: gx + 11, y2: GRAPH_BASE - COST[i].kept * UNIT * e,
                w: 16, tone: 'ok', op: 0.85
            });
            k.text(svg, {
                x: gx - 11, y: GRAPH_BASE - COST[i].heap * UNIT * e - 6, text: String(COST[i].heap),
                size: 9, bold: true, op: e
            });
            k.text(svg, {
                x: gx + 11, y: GRAPH_BASE - COST[i].kept * UNIT * e - 6, text: String(COST[i].kept),
                size: 9, bold: true, tone: 'ok', op: e
            });
        }
    }

    /**
     * 루트 원과 살아 있는 객체로 가는 참조선을 그린다. 표시 단계에서만 보인다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구
     */
    function drawRoot(svg, step, prev, t, k) {
        var was = prev && prev.roots, e = k.ez(t);
        var op = step.roots ? (was ? 1 : e) : was ? 1 - e : 0;
        var ids = [4, 8], i, p, dx, dy, d;
        if (op <= 0) return;
        for (i = 0; i < ids.length; i++) {
            p = pos('eden', (ids[i] - 1) % EDEN_N);
            dx = p.x - ROOT.x;
            dy = p.y - ROOT.y;
            d = Math.sqrt(dx * dx + dy * dy);
            k.link(svg, {
                x1: ROOT.x + (dx / d) * ROOT.r, y1: ROOT.y + (dy / d) * ROOT.r,
                x2: p.x - (dx / d) * (RADIUS + 4), y2: p.y - (dy / d) * (RADIUS + 4),
                tone: 'ok', op: op * 0.85, arrow: 'end'
            });
        }
        k.circle(svg, { cx: ROOT.x, cy: ROOT.y, r: ROOT.r, tone: 'accent', w: 2, op: op });
        k.text(svg, { x: ROOT.x, y: ROOT.y + 3, text: '루트', size: 9, bold: true, op: op });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '가비지 컬렉션',
        aspect: 1.3,
        minW: 500,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'calm', text: '아직 모름' },
            { tone: 'ok', text: '산 객체' },
            { tone: 'bad', text: '쓰레기' }
        ],

        /**
         * 위에는 Eden · Survivor · Old 칸과 객체 원을 그리고 아래에는 GC마다 훑는 객체 수 그래프를 그린다.
         * 이전 단계에도 있던 객체는 칸 사이를 움직이고, 새로 생긴 객체는 나타나고, 사라진 객체는 흐려진다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var idx = STEPS.indexOf(step);
            var cur = STATES[step.key], old = prev ? STATES[prev.key] : null;
            var e = prev ? k.ez(t) : 1;
            var i, o, was, a, b, ageOp;

            drawRegion(svg, k, 'eden', EDEN_N, 'Eden');
            drawRegion(svg, k, 'surv', 4, 'Survivor');
            drawRegion(svg, k, 'old', OLD_N, 'Old');
            k.line(svg, {
                x1: -150, y1: BASE_Y, x2: 20, y2: BASE_Y, tone: 'accent', w: 1.5, op: 0.6
            });
            k.text(svg, {
                x: 14, y: CAP_Y, text: 'Young', size: 9, anchor: 'end', bold: true, tone: 'accent'
            });
            k.line(svg, { x1: 64, y1: BASE_Y, x2: 134, y2: BASE_Y, tone: 'ok', w: 1.5, op: 0.6 });
            k.text(svg, {
                x: 99, y: CAP_Y, text: step.key === 'oldfull' ? '가득 참' : 'Old', size: 9,
                bold: true, tone: step.key === 'oldfull' ? 'bad' : 'ok'
            });

            drawRoot(svg, step, prev, t, k);

            for (i = 0; old && i < old.length; i++) {
                if (find(cur, old[i].id)) continue;
                a = pos(old[i].region, old[i].slot);
                drawObject(svg, k, old[i], a.x, a.y, 1 - e);
            }
            for (i = 0; i < cur.length; i++) {
                o = cur[i];
                b = pos(o.region, o.slot);
                was = find(old, o.id);
                if (was) {
                    a = pos(was.region, was.slot);
                    drawObject(svg, k, o, k.lerp(a.x, b.x, e), k.lerp(a.y, b.y, e), 1);
                    if (was.region !== o.region && e > 0.95) {
                        k.fx(svg, { kind: 'pop', cx: b.x, cy: b.y, r: RADIUS + 6, tone: 'ok' });
                    }
                } else {
                    drawObject(svg, k, o, b.x, b.y, e);
                }
            }

            ageOp = prev && prev.age === step.age ? 1 : e;
            if (step.age) {
                k.text(svg, {
                    x: SURV_X + DX * 0.5, y: AGE_Y, text: step.age, size: 9, bold: true,
                    tone: 'accent', op: ageOp
                });
            }

            k.text(svg, {
                x: 0, y: NOTE_Y, text: step.note, size: 10, bold: true,
                tone: step.key === 'oldfull' ? 'bad' : 'accent',
                op: prev && prev.note === step.note ? 1 : k.ez(k.seg(t, 0.4, 0.9))
            });

            drawGraph(svg, step, prev, t, k, idx);
        }
    });
})();