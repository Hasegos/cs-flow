/**
 * 일관 해싱 — 2.5D 시각화
 *
 * 위에는 해시 링 위에 서버와 키 36개를 올려 키가 시계 방향으로 처음 만나는 서버에 배정되는 모습을, 아래에는
 * 서버별 키 수와 서버를 한 대 늘릴 때 옮겨지는 키 수를 막대로 그린다. 서버를 한 지점씩 올릴 때와 서버당 8지점
 * (가상 노드)을 올릴 때를 비교하며, 위치와 담당은 파이썬 예제가 MD5로 계산한 값이다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var RING = 360,
        CY = -48,
        R = 84,
        KEY_R = 100,
        NOTE_Y = 68,
        BAR_TITLE_Y = 94,
        BASE = 182,
        UNIT = 3.6;

    var KEY_POS = [
        158, 54, 124, 151, 67, 260, 227, 235, 15, 286, 22, 332, 250, 158, 103, 250, 76, 9, 72, 72,
        192, 19, 255, 90, 52, 236, 50, 2, 296, 70, 25, 49, 217, 3, 40, 284
    ];
    var OWN = {
        one3: 'BABBACCCACAACBBCAAAABACBACAACAAACAAC',
        one4: 'BABBADDDADAADBBDAAAABADBADAADAAADAAD',
        many3: 'CACCAABBACACBCBBAAAABAABABAACAAABAAC',
        many4: 'CADCAABBACACBCBBADAABAADABADCAAABDAC'
    };
    var SINGLE = { A: 82, B: 202, C: 312, D: 301 };
    var TICKS = {
        A: [82, 58, 265, 15, 23, 67, 47, 70],
        B: [202, 145, 347, 233, 109, 67, 254, 202],
        C: [312, 277, 298, 120, 60, 333, 174, 144],
        D: [301, 130, 178, 98, 10, 179, 128, 175]
    };
    var TONE = { A: 'accent', B: 'ok', C: 'warn', D: 'calm' };
    var NAMES = ['A', 'B', 'C', 'D'];
    var BAR_X = { A: -105, B: -35, C: 35, D: 105 };
    var MOVED = [
        { name: 'hash % N', value: 26, tone: 'warn' },
        { name: '링 · 서버당 1지점', value: 11, tone: 'accent' },
        { name: '링 · 서버당 8지점', value: 5, tone: 'ok' }
    ];
    var SAMPLE = 0;

    var GOALS = [
        '해시 링에서 키가 서버를 찾는 법',
        '서버를 늘릴 때 옮겨지는 키',
        '가상 노드가 필요한 이유'
    ];

    var STEPS = [
        {
            key: 'ring', name: '해시 링', kind: '원리', goal: 0,
            title: '서버와 키를 같은 링에 올린다',
            body: '해시 링은 해시 값 0~359를 원으로 이어 붙인 공간입니다. 서버 이름과 키를 같은 해시 '
                + '함수에 넣어 이 원 위의 위치로 바꿉니다. 이 예에서는 서버 A · B · C와 키 36개의 위치를 '
                + 'MD5 해시를 360으로 나눈 나머지로 정했고, 맨 위가 0이며 시계 방향으로 커집니다.',
            shape: 'single', servers: 3, own: null, halo: false, bars: 'count',
            note: '서버와 키가 같은 링 위의 한 위치를 갖는다',
            hud: [['링 크기', '0 ~ 359', ''], ['서버', 'A · B · C', ''], ['키', '36개', '']]
        },
        {
            key: 'owner', name: '담당 서버', kind: '원리', goal: 0,
            title: '시계 방향으로 처음 만나는 서버',
            body: '키는 자기 위치에서 시계 방향으로 돌다가 처음 만나는 서버가 맡습니다. 키 36개는 A가 18개, '
                + 'B가 7개, C가 11개를 맡습니다. 서버들의 위치만 알면 키마다 담당 서버를 계산할 수 있어서 '
                + '키와 서버의 대응표를 따로 두지 않아도 됩니다.',
            shape: 'single', servers: 3, own: 'one3', halo: false, bars: 'count', travel: true,
            note: '키는 시계 방향으로 처음 만나는 서버가 맡는다',
            hud: [
                ['담당 규칙', '시계 방향 첫 서버', ''],
                ['서버별 키', '18 · 7 · 11', ''],
                ['계산', '표 없이 위치만', 'good']
            ]
        },
        {
            key: 'add', name: '서버 추가', kind: '원리', goal: 1,
            title: '서버를 더하면 이웃 구간만 옮겨진다',
            body: '서버 D를 301에 더하면 D와 앞 이웃 B 사이 구간의 키만 D로 옮겨집니다. 이 예에서는 C가 '
                + '맡던 키 11개가 D로 가고 나머지 25개는 그대로입니다. hash % N이라면 서버 수가 바뀌어 같은 '
                + '키 36개 가운데 26개가 옮겨집니다. 다만 서버를 한 점씩만 올리면 C는 키를 하나도 못 '
                + '가집니다.',
            shape: 'single', servers: 4, own: 'one4', halo: true, bars: 'count',
            note: 'D의 앞 구간 키 11개만 C에서 D로 옮겨진다',
            hud: [['옮겨진 키', '11개', 'good'], ['hash % N이면', '26개', 'bad'], ['C의 키', '0개', 'warn']]
        },
        {
            key: 'vnode', name: '가상 노드', kind: '함정', goal: 2,
            title: '서버를 여러 지점으로 쪼갠다',
            body: '한 점씩만 올리면 서버 사이 간격이 제각각이라 맡는 키가 쏠립니다. 서버 하나를 A#0, A#1처럼 '
                + '이름을 달리해 8번 올리면(가상 노드) 구간이 잘게 나뉩니다. 지점이 많을수록 평균에 가까워지지만 '
                + '키가 36개뿐인 이 예에서는 A 19개, B 9개, C 8개로 여전히 고르지 않습니다.',
            shape: 'ticks', servers: 3, own: 'many3', halo: false, bars: 'count',
            note: '서버마다 8개 지점을 올려 구간을 잘게 나눈다',
            hud: [['서버당 지점', '8개', ''], ['서버별 키', '19 · 9 · 8', ''], ['링 위 지점', '24개', '']]
        },
        {
            key: 'vnode-add', name: '가상 노드 추가', kind: '원리', goal: 2,
            title: '새 서버가 여러 서버에서 조금씩 가져온다',
            body: 'D도 8개 지점으로 올리면 D는 링 곳곳에서 키를 조금씩 가져옵니다. 옮겨진 키 5개는 A에서 '
                + '3개, B와 C에서 1개씩이라 이웃 한 서버가 구간을 통째로 내주지 않습니다. 옮겨지는 키도 '
                + '한 점씩 올릴 때의 11개보다 적습니다.',
            shape: 'ticks', servers: 4, own: 'many4', halo: true, bars: 'count',
            note: 'D가 A · B · C에서 5개를 나눠서 가져온다',
            hud: [
                ['옮겨진 키', '5개', 'good'],
                ['출처', 'A 3 · B 1 · C 1', ''],
                ['서버별 키', '16 · 8 · 7 · 5', '']
            ]
        },
        {
            key: 'summary', name: '이동량 비교', kind: '트레이드오프', goal: 2,
            title: '서버를 한 대 늘릴 때 옮겨지는 키',
            body: '서버를 3대에서 4대로 늘릴 때 옮겨지는 키는 hash % N이 26개, 링(한 점)이 11개, 링(서버당 '
                + '8지점)이 5개입니다. 새 서버가 가져갈 몫은 이상적으로 전체의 1/N인 9개 정도이고, 링은 '
                + '나머지 키를 그대로 둡니다. 분산 캐시나 분산 저장소에서 서버를 늘리고 줄일 때 쓰입니다.',
            shape: 'ticks', servers: 4, own: 'many4', halo: false, bars: 'moved',
            note: '서버가 바뀌어도 대부분의 키는 제자리에 있다',
            hud: [
                ['hash % N', '26개 이동', 'bad'],
                ['링 · 한 점', '11개 이동', 'warn'],
                ['링 · 8지점', '5개 이동', 'good']
            ]
        }
    ];

    /**
     * 링 위치를 화면 좌표로 바꾼다. 0이 맨 위이고 시계 방향으로 커진다.
     *
     * @param p 링 위치 (0~359)
     * @param r 중심에서의 거리
     * @returns 좌표 { x, y }
     */
    function at(p, r) {
        var a = (p / RING) * 2 * Math.PI - Math.PI / 2;
        return { x: r * Math.cos(a), y: CY + r * Math.sin(a) };
    }

    /**
     * 담당 문자열에서 서버별 키 수를 센다.
     *
     * @param own 키마다 담당 서버 문자를 이은 문자열
     * @returns 서버 이름을 키로 한 개수
     */
    function countOf(own) {
        var out = { A: 0, B: 0, C: 0, D: 0 }, i;
        for (i = 0; i < own.length; i++) out[own.charAt(i)] += 1;
        return out;
    }

    /**
     * 링의 두 위치 사이를 시계 방향으로 잇는 호를 진행도 p만큼 그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param k 그리기 도구
     * @param from 시작 위치
     * @param to 끝 위치
     * @param p 진행도 (0~1)
     */
    function drawArc(svg, k, from, to, p) {
        var span = ((to - from) % RING + RING) % RING, n = Math.max(2, Math.ceil(span / 4)), i;
        var a, b, head = from + span * p;
        for (i = 0; i < n; i++) {
            if (from + (span * i) / n >= head) break;
            a = at(from + (span * i) / n, R - 12);
            b = at(Math.min(head, from + (span * (i + 1)) / n), R - 12);
            k.line(svg, { x1: a.x, y1: a.y, x2: b.x, y2: b.y, tone: 'accent', w: 2.5 });
        }
        b = at(head, R - 12);
        k.circle(svg, { cx: b.x, cy: b.y, r: 4.5, tone: 'accent', w: 2 });
    }

    /**
     * 서버 이름을 담은 큰 원 또는 가상 노드의 작은 원을 링 위에 그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param k 그리기 도구
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param e 이전 단계에서 지금으로 가는 진행도 (0~1)
     */
    function drawServers(svg, k, step, prev, e) {
        var i, j, s, p, op, shown, was;
        for (i = 0; i < step.servers; i++) {
            s = NAMES[i];
            was = prev && i < prev.servers;
            shown = step.shape === 'single' ? (was && prev.shape === 'single' ? 1 : e) : 0;
            if (prev && prev.shape === 'single' && step.shape === 'ticks') shown = 1 - e;
            if (shown > 0.01) {
                p = at(SINGLE[s], R);
                op = shown * (was || !prev ? 1 : k.ez(e));
                k.circle(svg, { cx: p.x, cy: p.y, r: 11, tone: TONE[s], w: 2, op: op });
                k.text(svg, { x: p.x, y: p.y + 3.5, text: s, size: 10, bold: true, op: op });
            }
            if (step.shape !== 'ticks' && !(prev && prev.shape === 'ticks')) continue;
            shown = step.shape === 'ticks' ? (was && prev.shape === 'ticks' ? 1 : e) : 1 - e;
            if (shown <= 0.01) continue;
            for (j = 0; j < TICKS[s].length; j++) {
                p = at(TICKS[s][j], R);
                k.circle(svg, { cx: p.x, cy: p.y, r: 4.5, tone: TONE[s], w: 1.5, op: shown });
            }
        }
    }

    /**
     * 키 36개를 링 바깥쪽에 담당 서버 색으로 그린다. 담당이 바뀐 키는 테두리를 덧그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param k 그리기 도구
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     */
    function drawKeys(svg, k, step, prev) {
        var i, p, tone, o, moved;
        for (i = 0; i < KEY_POS.length; i++) {
            p = at(KEY_POS[i], KEY_R);
            o = step.own ? OWN[step.own].charAt(i) : null;
            moved = step.halo && prev && prev.own && OWN[prev.own].charAt(i) !== o;
            tone = o ? TONE[o] : 'calm';
            k.circle(svg, {
                cx: p.x, cy: p.y, r: 3.2, tone: tone, w: 1.5, fill: o ? undefined : 'none',
                op: o ? 1 : 0.7
            });
            if (moved) k.circle(svg, { cx: p.x, cy: p.y, r: 7, tone: tone, fill: 'none', w: 2 });
        }
    }

    /**
     * 아래 그래프: 서버별 키 수를 세로 막대로 그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param k 그리기 도구
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     */
    function drawCounts(svg, k, step, prev, t) {
        var i, s, c, was, h, e = prev ? k.ez(k.seg(t, 0.2, 0.9)) : 1;
        k.text(svg, { x: 0, y: BAR_TITLE_Y, text: '서버별 키 수', size: 10, bold: true });
        k.line(svg, { x1: -150, y1: BASE + 2, x2: 150, y2: BASE + 2, w: 1.5, op: 0.6 });
        c = step.own ? countOf(OWN[step.own]) : null;
        was = prev && prev.own ? countOf(OWN[prev.own]) : null;
        for (i = 0; i < NAMES.length; i++) {
            s = NAMES[i];
            k.text(svg, {
                x: BAR_X[s], y: BASE + 16, text: s, size: 10, bold: i < step.servers,
                dim: i >= step.servers, tone: i < step.servers ? TONE[s] : null
            });
            if (!c || i >= step.servers) continue;
            h = k.lerp(was && was[s] !== undefined ? was[s] : 0, c[s], e);
            k.line(svg, {
                x1: BAR_X[s], y1: BASE, x2: BAR_X[s], y2: BASE - h * UNIT, w: 22, tone: TONE[s],
                op: 0.85
            });
            k.text(svg, {
                x: BAR_X[s], y: BASE - h * UNIT - 6, text: String(Math.round(h)), size: 10,
                bold: true
            });
        }
    }

    /**
     * 마지막 단계의 그래프: 서버를 한 대 늘릴 때 옮겨지는 키 수를 가로 막대로 비교한다.
     *
     * @param svg 그릴 SVG 루트
     * @param k 그리기 도구
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     */
    function drawMoved(svg, k, prev, t) {
        var i, e, len, y;
        k.text(svg, {
            x: 0, y: BAR_TITLE_Y, text: '서버를 3대에서 4대로 늘릴 때 옮겨지는 키(36개 중)', size: 10,
            bold: true
        });
        for (i = 0; i < MOVED.length; i++) {
            y = BAR_TITLE_Y + 28 + i * 30;
            e = prev ? k.ez(k.seg(t, 0.1 + i * 0.12, 0.8 + i * 0.06)) : 1;
            len = MOVED[i].value * 6 * e;
            k.text(svg, {
                x: -30, y: y + 3, text: MOVED[i].name, size: 10, anchor: 'end', bold: true
            });
            k.line(svg, {
                x1: -22, y1: y, x2: -22 + len, y2: y, w: 14, tone: MOVED[i].tone, op: 0.85
            });
            k.text(svg, {
                x: -22 + len + 8, y: y + 3, text: String(MOVED[i].value), size: 10, anchor: 'start',
                bold: true, op: e
            });
        }
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '일관 해싱',
        aspect: 1.3,
        minW: 500,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '서버 A' },
            { tone: 'ok', text: '서버 B' },
            { tone: 'warn', text: '서버 C' },
            { tone: 'calm', text: '서버 D' }
        ],

        /**
         * 위에는 해시 링에 서버와 키를 올리고 아래에는 서버별 키 수 또는 옮겨지는 키 수를 막대로 그린다.
         * 담당이 바뀐 키는 테두리로 표시하고, 담당 서버 단계에서는 키 하나가 링을 따라 서버까지 간다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var e = prev ? k.ez(t) : 1, owner;

            k.circle(svg, { cx: 0, cy: CY, r: R, tone: 'calm', fill: 'none', w: 1.5, op: 0.6 });
            k.text(svg, { x: 0, y: CY - R + 22, text: '0', size: 9, dim: true });
            drawServers(svg, k, step, prev, e);
            drawKeys(svg, k, step, prev);

            if (step.travel) {
                owner = OWN[step.own].charAt(SAMPLE);
                drawArc(
                    svg, k, KEY_POS[SAMPLE], SINGLE[owner], prev ? k.ez(k.seg(t, 0.3, 0.95)) : 1
                );
            }

            k.text(svg, {
                x: 0, y: NOTE_Y, text: step.note, size: 10, bold: true, tone: 'accent',
                op: prev && prev.note === step.note ? 1 : k.ez(k.seg(t, 0.4, 0.9))
            });

            if (step.bars === 'moved') drawMoved(svg, k, prev, t);
            else drawCounts(svg, k, step, prev, t);
        }
    });
})();