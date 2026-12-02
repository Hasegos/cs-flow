/**
 * Copy-on-Write — 2.5D 시각화
 *
 * 부모와 자식의 페이지 테이블 사이에 물리 프레임 줄이 있다. fork 로 프레임을 모두 복사하는 것과
 * 공유하는 것을 비교하고, 쓰는 순간 그 페이지 하나만 새 프레임으로 복사되는 과정을 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var X = [-146, -14, 118, 250];
    var Y = { par: -180, frame: -50, copy: 80, chi: 210 };
    var PAGE = { hw: 54, hh: 20, body: 16 };

    var GOALS = [
        'fork 가 메모리를 모두 복사하면 왜 낭비인지',
        '쓰기 전까지 부모와 자식이 프레임을 공유하는 방법',
        '쓰는 순간 그 페이지만 복사되는 과정'
    ];

    var STEPS = [
        {
            key: 'base', name: 'fork 전', kind: '원리', goal: 0,
            title: '부모의 페이지 4개',
            body: '부모 프로세스의 페이지 4개가 물리 프레임 4개에 매핑돼 있습니다. 여기서 <code>fork</code> 로 자식을 만듭니다.',
            par: [[0, 1], [1, 1], [2, 1], [3, 1]], chi: null,
            now: ['p0', 'p1', 'p2', 'p3', 'f0', 'f1', 'f2', 'f3'],
            note: '프레임 4 · 복사한 페이지 0',
            hud: [
                ['프레임', '4 개', ''],
                ['복사한 페이지', '0 개', ''],
                ['프로세스', '부모 1', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '페이지 테이블은 프로세스마다 따로 있지만, 그 칸이 같은 프레임을 가리킬 수 있습니다.'
            }
        },
        {
            key: 'eager', name: '모두 복사', kind: '트레이드오프', goal: 0,
            title: '부모의 페이지를 전부 복사하면',
            body: '부모의 페이지 4개를 새 프레임에 전부 복사합니다. 프레임 <code>8</code> 개를 쓰고 복사한 페이지는 '
                + '<code>4</code> 개입니다. 자식이 곧바로 <code>exec</code> 으로 다른 프로그램이 되면 이 복사는 버려집니다.',
            par: [[0, 1], [1, 1], [2, 1], [3, 1]],
            chi: [[10, 1], [11, 1], [12, 1], [13, 1]],
            now: ['g0', 'g1', 'g2', 'g3'], eager: true, note: '모두 복사: 프레임 8 · 복사한 페이지 4',
            hud: [
                ['프레임', '8 개', 'bad'],
                ['복사한 페이지', '4 개', 'bad'],
                ['자식', '독립된 복사본', '']
            ],
            deltas: [
                ['+', '새 프레임 4개 할당'],
                ['-', '복사한 4페이지 중 쓰이지 않을 수 있음']
            ]
        },
        {
            key: 'cow', name: 'COW fork', kind: '원리', goal: 1,
            title: '복사하지 않고 공유합니다',
            body: '자식은 부모와 같은 프레임을 가리키는 페이지 테이블만 갖고, 양쪽 페이지를 모두 <code>읽기 전용</code> 으로 '
                + '바꿉니다. 프레임은 <code>4</code> 개 그대로이고 복사한 페이지는 <code>0</code> 개입니다.',
            par: [[0, 0], [1, 0], [2, 0], [3, 0]], chi: [[0, 0], [1, 0], [2, 0], [3, 0]],
            now: ['c0', 'c1', 'c2', 'c3'], note: 'COW: 프레임 4 · 복사한 페이지 0',
            hud: [
                ['프레임', '4 개', 'good'],
                ['복사한 페이지', '0 개', 'good'],
                ['페이지 권한', '읽기 전용', 'warn']
            ],
            deltas: [
                ['~', '양쪽 페이지: 쓰기 가능 → 읽기 전용'],
                ['+', '프레임 4개를 둘이 공유']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '페이지 테이블 자체를 복제하는 비용은 COW 에도 남습니다. 줄어드는 것은 데이터 복사입니다.'
            }
        },
        {
            key: 'read', name: '읽기', kind: '원리', goal: 1,
            title: '읽는 것은 공짜',
            body: '자식이 페이지 <code>P2</code> 를 읽습니다. 읽기는 읽기 전용 페이지에서도 가능하므로 아무것도 복사하지 않습니다.',
            par: [[0, 0], [1, 0], [2, 0], [3, 0]], chi: [[0, 0], [1, 0], [2, 0], [3, 0]],
            now: ['c2', 'f2'], hl: 'read', note: '읽기만 하면 복사 없음',
            hud: [
                ['프레임', '4 개', ''],
                ['복사한 페이지', '0 개', 'good'],
                ['자식의 P2', '읽기', '']
            ],
            deltas: [
                ['+', '읽기: 공유 프레임 F2 를 그대로 읽음']
            ]
        },
        {
            key: 'fault', name: '쓰기 폴트', kind: '함정', goal: 2,
            title: '쓰려는 순간 폴트가 납니다',
            body: '자식이 <code>P2</code> 에 씁니다. 읽기 전용 페이지에 쓰려 하므로 <code>페이지 폴트</code> 가 발생하고 '
                + '커널이 개입합니다. 그대로 쓰면 부모의 데이터도 바뀌어 버립니다.',
            par: [[0, 0], [1, 0], [2, 0], [3, 0]], chi: [[0, 0], [1, 0], [2, 0], [3, 0]],
            now: ['c2'], hl: 'fault', note: '읽기 전용 페이지에 쓰기 → 페이지 폴트',
            hud: [
                ['자식의 P2', '쓰기 시도', 'bad'],
                ['결과', '페이지 폴트', 'bad'],
                ['F2 를 가리키는 페이지', '2 개', 'warn']
            ],
            deltas: [
                ['-', '쓰기 막힘: 읽기 전용 페이지'],
                ['~', '커널이 개입']
            ]
        },
        {
            key: 'copy', name: '그 페이지만 복사', kind: '원리', goal: 2,
            title: 'F2 만 새 프레임에 복사',
            body: '커널이 <code>P2</code> 의 프레임만 새 프레임 <code>F4</code> 에 복사해 자식의 P2 가 가리키게 하고 쓰기를 '
                + '허용합니다. 부모의 P2 데이터는 그대로이고, 나머지 3개 페이지는 계속 공유합니다.',
            par: [[0, 0], [1, 0], [2, 0], [3, 0]], chi: [[0, 0], [1, 0], [12, 1], [3, 0]],
            now: ['g2'], hl: 'copy', note: '프레임 5 · 복사한 페이지 1',
            hud: [
                ['프레임', '5 개', ''],
                ['복사한 페이지', '1 개', 'good'],
                ['계속 공유', '3 페이지', 'good']
            ],
            deltas: [
                ['+', '새 프레임 F4 에 P2 복사'],
                ['~', '자식의 P2: F2 → F4, 쓰기 허용']
            ]
        },
        {
            key: 'own', name: '부모가 씀', kind: '원리', goal: 2,
            title: '이제 F2 는 부모 것 하나뿐',
            body: 'F2 를 가리키는 페이지는 부모 것 하나뿐이므로 부모가 <code>P2</code> 에 쓸 때는 복사 없이 쓰기만 허용하면 '
                + '됩니다. 복사한 페이지는 여전히 <code>1</code> 개입니다.',
            par: [[0, 0], [1, 0], [2, 1], [3, 0]], chi: [[0, 0], [1, 0], [12, 1], [3, 0]],
            now: ['p2', 'f2'], hl: 'own', note: '부모 쓰기: 복사 없이 허용',
            hud: [
                ['F2 를 가리키는 페이지', '1 개', 'good'],
                ['복사한 페이지', '1 개', ''],
                ['부모의 P2', '쓰기 가능', 'good']
            ],
            deltas: [
                ['~', '부모의 P2: 읽기 전용 → 쓰기 가능'],
                ['+', '추가 복사 없음']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '원리', goal: 2,
            title: '쓰는 순간까지 복사를 미룹니다',
            body: 'COW 는 fork 시점에 메모리를 복사하지 않고 공유하다가, 쓰는 순간 그 페이지만 복사합니다. fork 가 빠르고 '
                + '메모리를 아끼며 fork 직후 exec 하는 흔한 패턴의 낭비도 없앱니다. 쓰기가 많은 프로세스는 복사가 늘어 '
                + '이득이 줄어듭니다.',
            par: [[0, 0], [1, 0], [2, 1], [3, 0]], chi: [[0, 0], [1, 0], [12, 1], [3, 0]], now: [],
            note: '쓰지 않는 페이지는 끝까지 공유',
            hud: [
                ['fork 비용', '복사 없음', 'good'],
                ['복사 시점', '쓰는 순간', ''],
                ['쓰기가 많으면', '이득 감소', 'warn']
            ],
            deltas: [
                ['+', '쓰지 않는 페이지는 끝까지 공유'],
                ['-', '쓰기가 몰리면 복사가 늘어남']
            ],
            wide: true
        }
    ];

    /**
     * 페이지 위치를 유지하며 블록 하나와 그 이름을 그린다.
     *
     * @param k 그리기 도구 묶음(kit)
     * @param svg 그릴 SVG 루트
     * @param o 옵션 { cx, cy, tone, state, name }
     */
    function block(k, svg, o) {
        k.box(svg, {
            cx: o.cx, cy: o.cy, hw: PAGE.hw, hh: PAGE.hh, body: PAGE.body,
            tone: o.tone, state: o.state
        });
        k.text(svg, { x: o.cx, y: o.cy + 1, text: o.name, size: 9.5, bold: true });
    }

    /**
     * 프레임 번호가 가리키는 블록 자리. 10 이상은 복사한 프레임이고 아래 줄에 놓인다.
     *
     * @param f 프레임 번호 (0~3 원본, 10+쪽 번호는 복사본)
     * @returns 가운데 { x, y }
     */
    function frameAt(f) {
        return f < 10 ? { x: X[f], y: Y.frame } : { x: X[f - 10], y: Y.copy };
    }

    /**
     * 그 프레임을 가리키는 페이지 수.
     *
     * @param step 지금 단계
     * @param f 프레임 번호
     * @returns 개수
     */
    function refs(step, f) {
        var n = 0;
        step.par.concat(step.chi || []).forEach(function (p) {
            if (p[0] === f) n++;
        });
        return n;
    }

    /**
     * 복사한 프레임이 한 칸이라도 있는지.
     *
     * @param step 지금 단계
     * @returns 있으면 true
     */
    function hasCopy(step) {
        return step.par.concat(step.chi || []).some(function (p) {
            return p[0] >= 10;
        });
    }

    /**
     * 프레임 이름. 복사본은 원본 뒤 번호를 이어 붙인다.
     *
     * @param step 지금 단계
     * @param f 프레임 번호
     * @returns 이름
     */
    function frameName(step, f) {
        if (f < 10) return 'F' + f;
        return 'F' + (step.eager ? f - 6 : 4);
    }

    /**
     * 페이지 줄 하나와 그 줄에서 프레임으로 가는 화살표를 그린다.
     *
     * @param k 그리기 도구 묶음(kit)
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param t 단계 진행도 (0~1)
     * @param who 줄 이름 (p 부모, c 자식)
     */
    function drawPages(k, svg, step, t, who) {
        var rows = who === 'p' ? step.par : step.chi;
        if (!rows) return;
        var y = who === 'p' ? Y.par : Y.chi;
        rows.forEach(function (pg, i) {
            var f = frameAt(pg[0]);
            var tone = pg[1] ? 'accent' : 'warn';
            var up = who === 'c';
            k.link(svg, {
                x1: X[i], y1: up ? y - PAGE.hh + 2 : y + PAGE.hh + PAGE.body - 4,
                x2: f.x, y2: up ? f.y + PAGE.hh + PAGE.body + 3 : f.y - PAGE.hh - 4,
                tone: pg[0] >= 10 ? 'ok' : tone, w: 2, op: 0.65, head: 8
            });
            block(k, svg, {
                cx: X[i], cy: y, tone: tone, name: 'P' + i,
                state: step.now.indexOf(who + i) >= 0 ? 'now' : 'done'
            });
        });
    }

    /**
     * 물리 프레임 블록과 참조 수를 그린다. 둘이 공유하는 프레임은 노랗게, 복사한 프레임은 초록으로 칠한다.
     *
     * @param k 그리기 도구 묶음(kit)
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param t 단계 진행도 (0~1)
     */
    function drawFrames(k, svg, step, t) {
        var seen = {};
        step.par.concat(step.chi || []).forEach(function (p) {
            var f = p[0];
            if (seen[f]) return;
            seen[f] = true;
            var at = frameAt(f);
            var copy = f >= 10;
            var id = (copy ? 'g' + (f - 10) : 'f' + f);
            block(k, svg, {
                cx: at.x, cy: at.y, name: frameName(step, f),
                tone: copy ? 'ok' : (refs(step, f) > 1 ? 'warn' : 'accent'),
                state: step.now.indexOf(id) >= 0 ? 'now' : 'done'
            });
            if (!copy) {
                k.text(svg, {
                    x: at.x + 10, y: at.y + PAGE.hh + PAGE.body + 30, size: 9, bold: true,
                    anchor: 'start',
                    text: '×' + refs(step, f), tone: refs(step, f) > 1 ? 'warn' : undefined
                });
            }
        });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'Copy-on-Write',
        pad: 16,
        aspect: 1.62,
        readable: true,
        view: '-320 -230 640 560',
        duration: 0,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '쓸 수 있는 페이지 · 한 곳만 가리키는 프레임' },
            { tone: 'warn', text: '읽기 전용 페이지 · 공유하는 프레임 (×숫자 = 가리키는 페이지 수)' },
            { tone: 'ok', text: '쓰기 때문에 새로 복사한 프레임' }
        ],

        /**
         * 부모 페이지 테이블, 물리 프레임, 복사한 프레임, 자식 페이지 테이블을 네 줄로 그린다.
         * fork 직후 공유, 읽기, 쓰기 폴트, 그 페이지 하나만 복사되는 장면이 같은 줄 위에서 바뀐다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var rows = [
                ['부모 페이지', Y.par],
                ['물리 프레임', Y.frame],
                ['복사한 프레임', Y.copy],
                ['자식 페이지', Y.chi]
            ];
            for (var i = 0; i < rows.length; i++) {
                if (i === 2 ? !hasCopy(step) : (i === 3 && !step.chi)) continue;
                k.text(svg, {
                    x: -316, y: rows[i][1] + 6, text: rows[i][0], size: 8, anchor: 'start',
                    bold: true, wrap: 90
                });
            }
            drawPages(k, svg, step, t, 'p');
            drawPages(k, svg, step, t, 'c');
            drawFrames(k, svg, step, t);
            k.text(svg, {
                x: 0, y: 296, text: step.note, size: 9, wrap: 560, bold: true, plate: true,
                tone: step.hl === 'fault' ? 'bad' : undefined
            });
            if (step.hl === 'fault') k.fx(svg, {
                kind: 'burst', cx: X[2], cy: Y.chi, r: 48, tone: 'bad'
            });
        }
    });
})();