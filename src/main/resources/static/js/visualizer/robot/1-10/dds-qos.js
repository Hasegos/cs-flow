/**
 * DDS QoS — 2.5D 시각화
 *
 * 발행자가 제공하는 QoS 와 구독자가 요청하는 QoS 를 칩으로 맞대고, 가운데 DDS 가 항목마다 호환 여부를 판정한다. 맞지 않으면 연결이 조용히 끊기고, 내구성은 늦게
 * 온 구독자가 지난 값을 받는지를 가른다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HW = 56, HH = 26, BODY = 36, CY = -80;
    var LINK_Y = CY + 14;
    var CHIP_W = 250, CHIP_H = 34, ROW0 = 90, ROW_GAP = 62;
    var SLOT_Y = 290;

    var NODES = {
        P: { name: '발행자', note: '제공(offered)', tone: 'warn', icon: 'chip', cx: -250 },
        M: { name: 'DDS', note: 'QoS 매칭', tone: 'calm', icon: 'stack', cx: 0 },
        S: { name: '구독자', note: '요청(requested)', tone: 'accent', icon: 'chip', cx: 250 }
    };

    var ROWS = ['reliability', 'durability', 'history'];
    var RANK = { BEST_EFFORT: 0, RELIABLE: 1, VOLATILE: 0, TRANSIENT_LOCAL: 1 };
    var DEF = ['RELIABLE', 'VOLATILE', 'KEEP_LAST 10'];
    var SENSOR = ['BEST_EFFORT', 'VOLATILE', 'KEEP_LAST 5'];
    var FAST = ['BEST_EFFORT', 'VOLATILE', 'KEEP_LAST 10'];
    var MAPQ = ['RELIABLE', 'TRANSIENT_LOCAL', 'KEEP_LAST 1'];
    var LATE = ['RELIABLE', 'VOLATILE', 'KEEP_LAST 1'];

    var GOALS = [
        'QoS 가 발행자는 제공하고 구독자는 요청하는 약속이라는 것',
        '요청이 제공으로 충족돼야 연결된다는 규칙',
        '맞지 않으면 오류 없이 데이터만 끊긴다는 것',
        '내구성이 늦게 온 구독자의 지난 값 수신을 가르는 방식'
    ];

    var STEPS = [
        {
            key: 'intro', name: '개요', kind: '원리', goal: 0,
            title: 'QoS 는 품질 약속입니다',
            body: 'QoS(Quality of Service)는 발행자와 구독자가 데이터를 어떤 품질 규칙으로 주고받을지 정하는 설정입니다. '
                + '발행자는 <code>제공(offered)</code>, 구독자는 <code>요청(requested)</code> 을 내고, '
                + '요청이 제공으로 충족돼야 둘이 연결됩니다.',
            on: [], pub: null, sub: null, link: '', verdict: ['요청 ≤ 제공 이면 연결', 'accent'],
            hud: [
                ['제공', '—', ''],
                ['요청', '—', ''],
                ['연결', '시작 전', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '발행자는 "이 품질로 줄 수 있다", 구독자는 "이 품질로 받고 싶다" 를 말하고 DDS 가 둘을 맞춰 봅니다.'
            },
            wide: true
        },
        {
            key: 'offer', name: '제공', kind: '원리', goal: 0,
            title: '발행자가 제공할 QoS 를 정합니다',
            body: 'depth 만 정수로 주고 발행자를 만들면 나머지는 기본 프로필이 적용됩니다. 기본값은 신뢰성 <code>RELIABLE</code>, '
                + '내구성 <code>VOLATILE</code>, 이력 최근 10개(<code>KEEP_LAST</code>, depth 10)입니다.',
            on: ['P'], pub: DEF, sub: null, link: '', verdict: ['발행자가 제공할 품질을 정했습니다', 'warn'],
            hud: [
                ['제공', 'RELIABLE · VOLATILE', ''],
                ['요청', '—', ''],
                ['연결', '대기', '']
            ],
            deltas: [
                ['+', '발행자 제공: RELIABLE / VOLATILE / depth 10']
            ]
        },
        {
            key: 'match', name: '호환', kind: '원리', goal: 1,
            title: '요청이 제공으로 충족되면 연결됩니다',
            body: '구독자도 기본 QoS 로 만들면 같은 값을 요청합니다. DDS 가 두 설정을 항목별로 비교해 '
                + '요청이 제공으로 충족되므로 연결합니다. 신뢰성이 <code>RELIABLE</code> 이라 유실되면 다시 보내 줍니다.',
            on: ['M', 'S'], pub: DEF, sub: DEF, link: 'ok', flow: true,
            verdict: ['신뢰성 · 내구성 모두 호환 → 연결됨', 'ok'],
            hud: [
                ['제공', '기본 QoS', ''],
                ['요청', '기본 QoS', ''],
                ['연결', '연결됨', 'good']
            ],
            deltas: [
                ['+', 'DDS 가 두 설정을 비교'],
                ['+', '호환 → 연결됨']
            ]
        },
        {
            key: 'besteffort', name: 'BEST_EFFORT', kind: '원리', goal: 1,
            title: '약한 요청은 강한 제공으로 충족됩니다',
            body: '센서 값을 받는 구독자는 <code>BEST_EFFORT</code> 를 요청하기도 합니다. 유실돼도 다시 보내지 않고 최신 값을 '
                + '빨리 받겠다는 뜻입니다. 발행자의 RELIABLE 제공은 BEST_EFFORT 요청보다 강한 약속이라 호환됩니다. '
                + '다만 이 구독자에게는 유실돼도 재전송이 없습니다.',
            on: ['S'], pub: DEF, sub: FAST, link: 'ok', flow: true,
            verdict: ['RELIABLE ≥ BEST_EFFORT → 호환', 'ok'],
            spot: [250, ROW0, 'accent'],
            hud: [
                ['제공', 'RELIABLE', ''],
                ['요청', 'BEST_EFFORT', ''],
                ['연결', '연결됨', 'good']
            ],
            deltas: [
                ['~', '구독자 요청: RELIABLE → BEST_EFFORT'],
                ['-', '유실돼도 재전송 없음']
            ]
        },
        {
            key: 'mismatch', name: '불일치', kind: '함정', goal: 2,
            title: '요청이 제공보다 강하면 연결되지 않습니다',
            body: '센서 드라이버는 센서용 프로파일(<code>BEST_EFFORT</code>, depth 5)로 발행하는 경우가 많습니다. '
                + '구독 노드가 기본값(RELIABLE)으로 구독하면 요청이 제공보다 강해 호환되지 않고 연결을 맺지 않습니다. '
                + '오류로 멈추지 않고 데이터만 오지 않으며, 경고 로그와 <code>ros2 topic info --verbose</code> 가 단서입니다.',
            on: ['P', 'M'], pub: SENSOR, sub: DEF, link: 'bad',
            verdict: ['BEST_EFFORT < RELIABLE → 연결 안 됨', 'bad'],
            warn: 'WARN: incompatible QoS … RELIABILITY',
            burst: [126, LINK_Y],
            hud: [
                ['제공', 'BEST_EFFORT', 'warn'],
                ['요청', 'RELIABLE', 'bad'],
                ['연결', '안 됨', 'bad']
            ],
            deltas: [
                ['-', '신뢰성: 제공 < 요청'],
                ['-', '콜백이 호출되지 않음']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '고치려면 구독자의 QoS 를 BEST_EFFORT 로 낮춥니다. rclpy 에는 센서용 '
                    + 'qos_profile_sensor_data 가 있습니다.'
            }
        },
        {
            key: 'keep', name: '늦은 구독자', kind: '함정', goal: 3,
            title: 'VOLATILE 구독자는 지난 값을 못 받습니다',
            body: '지도 서버가 <code>TRANSIENT_LOCAL</code>, depth 1 로 발행하면 마지막 메시지 <code>map '
                + '#1</code> 을 발행자가 보관합니다. 나중에 시작한 구독자가 기본 내구성(VOLATILE)이면 연결은 되지만 이미 발행된 map #1 '
                + '을 요청하지 않아 받지 못합니다.',
            on: ['S'], pub: MAPQ, sub: LATE, link: 'ok', slots: true, mem: true, got: false,
            verdict: ['연결은 됐지만 지난 map #1 은 받지 못함', 'bad'],
            spot: [-250, SLOT_Y, 'warn'],
            hud: [
                ['제공', 'TRANSIENT_LOCAL', ''],
                ['요청', 'VOLATILE', 'warn'],
                ['받은 값', '없음', 'bad']
            ],
            deltas: [
                ['+', '발행자가 map #1 을 보관'],
                ['-', '늦게 온 구독자는 받지 못함']
            ]
        },
        {
            key: 'transient', name: '지난 값 수신', kind: '원리', goal: 3,
            title: 'TRANSIENT_LOCAL 구독자는 지난 값을 받습니다',
            body: '구독자도 <code>TRANSIENT_LOCAL</code> 로 만들면 연결되는 순간 발행자가 보관하던 map #1 을 전달합니다. '
                + '늦게 시작한 노드도 현재 지도를 바로 받습니다. 보관은 발행자가 살아 있는 동안만 유효하고 보관 개수는 depth 가 정합니다.',
            on: ['M'], pub: MAPQ, sub: MAPQ, link: 'ok', slots: true, mem: true, got: true,
            xfer: true,
            verdict: ['연결되는 순간 보관된 map #1 을 전달', 'ok'],
            spot: [250, SLOT_Y, 'ok'],
            hud: [
                ['제공', 'TRANSIENT_LOCAL', ''],
                ['요청', 'TRANSIENT_LOCAL', 'good'],
                ['받은 값', 'map #1', 'good']
            ],
            deltas: [
                ['~', '구독자 요청: VOLATILE → TRANSIENT_LOCAL'],
                ['+', '보관된 map #1 수신']
            ]
        },
        {
            key: 'rule', name: '정리', kind: '원리', goal: 3,
            title: '요청이 제공으로 충족될 때만 연결됩니다',
            body: '신뢰성과 내구성 모두 <code>BEST_EFFORT &lt; RELIABLE</code>, <code>VOLATILE &lt; '
                + 'TRANSIENT_LOCAL</code> 순으로 강한 약속입니다. 제공이 요청 이상이면 연결되고, 아니면 아무 알림 없이 끊깁니다. 지도 · '
                + '정적 설정은 TRANSIENT_LOCAL, 계속 흐르는 센서 값은 VOLATILE 이 맞습니다.',
            on: [], pub: MAPQ, sub: MAPQ, link: 'ok', slots: true, mem: true, got: true,
            verdict: ['요청이 제공으로 충족돼야 연결됩니다', 'accent'],
            rank: 'BEST_EFFORT < RELIABLE · VOLATILE < TRANSIENT_LOCAL',
            hud: [
                ['규칙', '요청 ≤ 제공', ''],
                ['연결', '호환될 때만', 'good'],
                ['실패', '조용히 끊김', 'warn']
            ],
            deltas: [
                ['+', '제공 ≥ 요청 이면 연결'],
                ['-', '불일치는 오류가 아니라 침묵']
            ]
        }
    ];

    /**
     * 블록의 상태. 이번 단계에 나서면 now, 앞에서 나선 적이 있으면 done, 아직이면 idle 이다.
     *
     * @param step 지금 단계
     * @param id 블록 이름
     * @returns now, done, idle 중 하나
     */
    function stateOf(step, id) {
        if (step.on.indexOf(id) >= 0) return 'now';
        for (var i = 0; i < STEPS.length && STEPS[i] !== step; i++) {
            if (STEPS[i].on.indexOf(id) >= 0) return 'done';
        }
        return 'idle';
    }

    /**
     * 칩 값이 직전 단계와 달라졌는지 본다.
     *
     * @param step 지금 단계
     * @param prev 직전 단계 (없으면 null)
     * @param key 발행자면 pub, 구독자면 sub
     * @param i 항목 번호
     * @returns 값이 있고 직전과 다르면 true
     */
    function chipChanged(step, prev, key, i) {
        var cur = step[key];
        return !!cur && (!prev || !prev[key] || prev[key][i] !== cur[i]);
    }

    /**
     * 항목이 호환되는지 본다. 신뢰성 · 내구성만 비교하고 이력은 비교하지 않는다.
     *
     * @param step 지금 단계
     * @param i 항목 번호
     * @returns 호환이면 true, 아니면 false, 비교할 수 없으면 null
     */
    function compatible(step, i) {
        if (!step.pub || !step.sub || i > 1) return null;
        return RANK[step.pub[i]] >= RANK[step.sub[i]];
    }

    /**
     * 0 과 1 사이에서만 진행도를 돌려준다. 시작 전이나 끝난 뒤에는 고리를 그리지 않는다.
     *
     * @param p 진행도
     * @returns 진행 중이면 p, 아니면 undefined
     */
    function ringAt(p) {
        return p > 0 && p < 1 ? p : undefined;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'DDS QoS',
        pad: 16,
        aspect: 1.3,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'warn', text: '발행자 — 제공하는 QoS' },
            { tone: 'accent', text: '구독자 — 요청하는 QoS' },
            { tone: 'ok', text: '호환 — 연결됨' },
            { tone: 'bad', text: '불일치 — 연결 안 됨' }
        ],

        /**
         * 발행자 · DDS · 구독자 블록을 나란히 놓고, 양쪽 아래에 신뢰성 · 내구성 · 이력 칩을 맞댄다. 가운데 열에 항목별 호환 표시를 띄우고, 늦은 구독자
         * 단계에서는 발행자가 보관한 값과 구독자가 받은 값을 칸으로 보여 준다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var P = NODES.P, M = NODES.M, S = NODES.S;
            var link = step.link;

            k.link(svg, {
                x1: P.cx + HW + 3, y1: LINK_Y, x2: M.cx - HW - 6, y2: LINK_Y,
                tone: step.pub ? 'warn' : 'calm', w: 2.6, head: 9,
                op: step.pub ? 0.85 : 0.3, dash: step.pub ? null : '7 6',
                t: step.flow ? ringAt(k.seg(t, 0, 0.5)) : undefined, ring: 'warn', ringR: 6
            });
            k.link(svg, {
                x1: M.cx + HW + 6, y1: LINK_Y, x2: S.cx - HW - 3, y2: LINK_Y,
                tone: link === 'ok' ? 'ok' : (link === 'bad' ? 'bad' : 'calm'), w: 2.6, head: 9,
                arrow: link === 'bad' ? 'none' : 'end',
                op: link ? 0.85 : 0.3, dash: link === 'ok' ? null : '7 6',
                t: step.flow ? ringAt(k.seg(t, 0.5, 1)) : undefined, ring: 'warn', ringR: 6
            });
            if (step.slots && step.xfer) {
                k.link(svg, {
                    x1: P.cx + 60, y1: SLOT_Y, x2: S.cx - 60, y2: SLOT_Y,
                    tone: 'warn', w: 2, head: 8, op: 0.5, dash: '7 6'
                });
            }

            var notes = [];
            ['P', 'M', 'S'].forEach(function (id) {
                var n = NODES[id];
                var state = stateOf(step, id);
                var rise = state === 'now' ? 9 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                var y = CY - rise;
                k.box(svg, {
                    cx: n.cx, cy: CY, hw: HW, hh: HH, body: BODY,
                    tone: n.tone, state: state, rise: rise
                });
                k.icon(svg, {
                    x: n.cx, y: y - k.u(12), kind: n.icon, size: 13,
                    op: state === 'idle' ? 0.3 : 0.85
                });
                notes.push({
                    x: n.cx, y: y + k.u(11), text: n.name, size: 10.5, bold: true,
                    dim: state === 'idle'
                });
                notes.push({
                    x: n.cx, y: CY + HH + BODY + 32, text: n.note, size: 9.5, dim: state === 'idle'
                });
            });

            var chips = [];
            [['pub', P, 'warn'], ['sub', S, 'accent']].forEach(function (side) {
                var vals = step[side[0]];
                ROWS.forEach(function (row, i) {
                    var yc = ROW0 + i * ROW_GAP;
                    var val = vals ? vals[i] : null;
                    var fail = compatible(step, i) === false;
                    var changed = chipChanged(step, prev, side[0], i);
                    k.cell(svg, {
                        x: side[1].cx - CHIP_W / 2, y: yc - CHIP_H / 2, w: CHIP_W, h: CHIP_H, r: 5,
                        tone: fail ? 'bad' : side[2],
                        state: !val ? 'idle' : (changed || fail ? 'now' : 'done')
                    });
                    chips.push({
                        x: side[1].cx, y: yc, text: val || '—', dim: !val, changed: changed
                    });
                });
            });

            ROWS.forEach(function (row, i) {
                var yc = ROW0 + i * ROW_GAP;
                var ok = compatible(step, i);
                k.text(svg, {
                    x: 0, y: yc - 30, text: row, size: 9.5, dim: !(step.pub && step.sub)
                });
                if (ok === null) {
                    if (step.pub && step.sub) k.text(svg, {
                        x: 0, y: yc, text: '–', size: 9, dim: true
                    });
                    return;
                }
                k.circle(svg, { cx: 0, cy: yc, r: 14, tone: ok ? 'ok' : 'bad' });
                k.text(svg, { x: 0, y: yc, text: ok ? '✓' : '✕', size: 9, bold: true });
            });

            chips.forEach(function (c) {
                var node = k.text(svg, {
                    x: c.x, y: c.y, text: c.text, size: 9.5, bold: !c.dim, dim: c.dim
                });
                if (c.changed) k.mark(node, 'label');
            });

            if (step.slots) {
                var slots = [
                    {
                        x: P.cx, label: '발행자가 보관', tone: 'warn', has: step.mem, text: 'map #1',
                        fresh: step.mem && (!prev || !prev.mem), op: 1
                    },
                    {
                        x: S.cx, label: '구독자가 받은 것', tone: step.got ? 'ok' : 'bad', has: step.got,
                        text: 'map #1', fresh: step.got && (!prev || !prev.got),
                        op: step.xfer ? k.seg(t, 0.8, 1) : 1
                    }
                ];
                slots.forEach(function (s) {
                    k.text(svg, { x: s.x, y: SLOT_Y - 32, text: s.label, size: 9.5, dim: true });
                    k.cell(svg, {
                        x: s.x - 60, y: SLOT_Y - 17, w: 120, h: 34, r: 6, tone: s.tone,
                        state: s.has ? (s.fresh ? 'now' : 'done')
                            : (s.tone === 'bad' ? 'now' : 'idle')
                    });
                    var node = k.text(svg, {
                        x: s.x, y: SLOT_Y,
                        text: s.has ? s.text : (s.tone === 'bad' ? '없음' : '비어 있음'),
                        size: 10, bold: true,
                        tone: s.has ? undefined : (s.tone === 'bad' ? 'bad' : undefined),
                        dim: !s.has && s.tone !== 'bad', op: s.has ? s.op : 1
                    });
                    if (s.fresh) k.mark(node, 'label');
                });
                var mv = step.xfer ? k.ez(k.seg(t, 0.05, 0.85)) : 0;
                if (mv > 0 && mv < 1) {
                    k.circle(svg, {
                        cx: k.lerp(P.cx + 60, S.cx - 60, mv), cy: SLOT_Y, r: 10, tone: 'warn', w: 2
                    });
                }
            }

            notes.forEach(function (n) {
                k.text(svg, {
                    x: n.x, y: n.y, text: n.text, size: n.size, bold: n.bold, dim: n.dim,
                    plate: true
                });
            });

            var vy = step.slots ? 352 : 266;
            var verdict = k.text(svg, {
                x: 0, y: vy, text: step.verdict[0], size: 10, bold: true, tone: step.verdict[1],
                wrap: 600, plate: true
            });
            if (prev && prev !== step && prev.verdict[0] !== step.verdict[0]) {
                k.mark(verdict, 'label');
            }
            if (step.warn) {
                k.mark(k.text(svg, {
                    x: 0, y: vy + 54, text: step.warn, size: 9.5, tone: 'warn', plate: true
                }), 'label');
            }
            if (step.rank) {
                k.text(svg, {
                    x: 0, y: vy + 54, text: step.rank, size: 9, dim: true, wrap: 600, plate: true
                });
            }

            if (step.spot) {
                k.fx(svg, {
                    cx: step.spot[0], cy: step.spot[1], r: 36, kind: 'spot', tone: step.spot[2]
                });
            }
            if (step.burst) {
                k.fx(svg, {
                    cx: step.burst[0], cy: step.burst[1], r: 18, kind: 'burst', tone: 'bad'
                });
                k.fxCross(svg, { cx: step.burst[0], cy: step.burst[1], r: 10 });
            }
        }
    });
})();