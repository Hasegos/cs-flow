/**
 * 캐시 일관성(MESI) — 2.5D 시각화
 *
 * 코어 둘이 같은 주소를 각자 캐시에 들고 있다. 한쪽이 쓰면 다른 쪽 복사본이
 * 어떻게 되는지를 라인 상태 글자(I · E · S · M)로 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var V0 = 10, V1 = 20, V2 = 30;

    var CORE = [
        { cx: -170, cy: -90, hw: 58, hh: 25, body: 32, name: '코어 0' },
        { cx: 170, cy: -90, hw: 58, hh: 25, body: 32, name: '코어 1' }
    ];

    var MEM = { cx: 0, cy: 115, hw: 72, hh: 27, body: 34 };

    var STATE = {
        I: { text: '무효', tone: 'calm' },
        E: { text: '단독', tone: 'ok' },
        S: { text: '공유', tone: 'accent' },
        M: { text: '수정됨', tone: 'warn' }
    };

    var GOALS = [
        '코어마다 캐시를 따로 가지면 무엇이 문제인지',
        '라인 상태 네 가지가 각각 무엇을 뜻하는지',
        '쓰기 전에 무효화 신호를 보내는 이유',
        '수정됨 라인이 한 캐시에만 있을 수 있는 이유'
    ];

    var STEPS = [
        {
            key: 'init', name: '시작', kind: '원리', goal: 0,
            title: '둘 다 아직 안 읽었습니다',
            body: '메모리의 변수 <code>X</code> 는 <code>' + V0 + '</code> 입니다. 코어 둘은 각자 캐시를 가지고 있지만 '
                + '아직 X 를 읽지 않았습니다. 두 라인 모두 <code>무효(I)</code> 입니다.',
            c: [['I', null], ['I', null]], mem: V0, act: -1, msg: '',
            hud: [
                ['코어 0', '무효(I)', ''],
                ['코어 1', '무효(I)', ''],
                ['메모리 X', String(V0), '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '캐시가 코어마다 따로 있으면 같은 주소의 복사본이 여러 벌 생깁니다. 그 복사본들을 맞춰 주는 약속이 필요합니다.'
            },
            value: V0
        },
        {
            key: 'read0', name: '코어0 읽기', kind: '원리', goal: 1,
            title: '코어 0 이 읽습니다',
            body: '다른 캐시에 복사본이 없으므로 <code>단독(E)</code> 로 들어옵니다. 나만 가지고 있다는 뜻이라, '
                + '나중에 고칠 때 아무에게도 알릴 필요가 없습니다.',
            c: [['E', V0], ['I', null]], mem: V0, act: 0, msg: '읽기 요청',
            hud: [
                ['코어 0', '단독(E)', 'good'],
                ['코어 1', '무효(I)', ''],
                ['메모리 X', String(V0), '']
            ],
            deltas: [
                ['~', '코어 0: 무효(I) → 단독(E)'],
                ['+', '메모리에서 ' + V0 + ' 을 가져옴']
            ],
            value: V0
        },
        {
            key: 'write0', name: '코어0 쓰기', kind: '원리', goal: 2,
            title: '단독 라인은 조용히 고칩니다',
            body: '코어 0 이 <code>' + V1 + '</code> 을 씁니다. 단독(E) 라인이라 다른 캐시에 알릴 필요가 없어 '
                + '곧바로 <code>수정됨(M)</code> 이 됩니다. 이제 메모리의 ' + V0 + ' 은 낡은 값입니다.',
            c: [['M', V1], ['I', null]], mem: V0, act: 0, msg: '신호 없음', bus: -1,
            hud: [
                ['코어 0', '수정됨(M)', 'warn'],
                ['코어 1', '무효(I)', ''],
                ['메모리 X', String(V0) + ' (낡음)', 'bad']
            ],
            deltas: [
                ['~', '코어 0: 단독(E) → 수정됨(M)'],
                ['-', '메모리 값이 낡아짐']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '단독(E) 가 있는 이유가 이것입니다. 신호를 보내지 않고 바로 고칠 수 있습니다.'
            },
            value: V0
        },
        {
            key: 'read1', name: '코어1 읽기', kind: '원리', goal: 1,
            title: '최신 값은 메모리가 아니라 코어 0 에게 있습니다',
            body: '코어 1 이 X 를 읽으려 합니다. 수정됨(M) 라인을 가진 코어 0 이 최신 값 <code>' + V1 + '</code> 을 '
                + '내줍니다. 메모리에도 함께 반영되고, 두 라인 모두 <code>공유(S)</code> 가 됩니다.',
            c: [['S', V1], ['S', V1]], mem: V1, act: 1, msg: '데이터 제공', bus: 0, peer: 'accent',
            hud: [
                ['코어 0', '공유(S)', 'good'],
                ['코어 1', '공유(S)', 'good'],
                ['메모리 X', String(V1), 'good']
            ],
            deltas: [
                ['~', '코어 0: 수정됨(M) → 공유(S)'],
                ['~', '코어 1: 무효(I) → 공유(S)'],
                ['~', '메모리 X: ' + V0 + ' → ' + V1]
            ],
            value: V1
        },
        {
            key: 'inval', name: '무효화', kind: '함정', goal: 2,
            title: '공유 라인에 쓰려면 먼저 알려야 합니다',
            body: '코어 0 이 <code>' + V2 + '</code> 를 씁니다. 공유(S) 라인이므로 다른 복사본이 있습니다. '
                + '먼저 무효화 신호를 보내 코어 1 의 라인을 <code>무효(I)</code> 로 만든 뒤에야 수정됨(M) 으로 바꿉니다.',
            c: [['M', V2], ['I', null]], mem: V1, act: 0, msg: '무효화 신호', bus: -1, peer: 'bad',
            hud: [
                ['코어 0', '수정됨(M)', 'warn'],
                ['코어 1', '무효(I)', 'bad'],
                ['메모리 X', String(V1) + ' (낡음)', 'bad']
            ],
            deltas: [
                ['~', '코어 1: 공유(S) → 무효(I)'],
                ['~', '코어 0: 공유(S) → 수정됨(M)'],
                ['-', '무효화 신호가 버스를 한 번 탄다']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '이 신호가 비용입니다. 여러 코어가 같은 라인에 번갈아 쓰면 라인이 계속 오가며 느려집니다.'
            },
            value: V1
        },
        {
            key: 'rule', name: '정리', kind: '원리', goal: 3,
            title: '수정됨 라인은 한 캐시에만',
            body: '쓰기 전에 반드시 다른 복사본을 무효로 만들기 때문에, 어느 시점에도 <code>수정됨(M)</code> 라인은 '
                + '한 캐시에만 있습니다. 코어 1 이 다시 읽으면 코어 0 이 최신 값을 내줍니다. '
                + '이 약속 덕분에 모든 코어가 같은 값을 봅니다.',
            c: [['M', V2], ['I', null]], mem: V1, act: -1, msg: '',
            hud: [
                ['코어 0', '수정됨(M)', 'warn'],
                ['코어 1', '무효(I)', ''],
                ['메모리 X', String(V1) + ' (낡음)', '']
            ],
            deltas: [
                ['+', '어느 때든 최신 값을 가진 곳은 하나'],
                ['-', '복사본이 많을수록 맞추는 비용이 는다']
            ],
            value: V1
        }
    ];

    /**
     * 메모리 값이 낡았는지 본다. 어느 캐시가 수정됨(M)이면 최신 값이 그 캐시에만 있으므로 낡은 값이다.
     *
     * @param s 단계
     * @returns 낡았으면 true
     */
    function isStale(s) {
        return s.c[0][0] === 'M' || s.c[1][0] === 'M';
    }

    /**
     * 메모리 아래에 적는 글.
     *
     * @param s 단계
     * @returns 메모리 값과 낡았는지
     */
    function memLabel(s) {
        return 'X = ' + s.mem + (isStale(s) ? ' · 낡은 값' : '');
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '캐시 일관성(MESI)',
        pad: 16,
        aspect: 1.35,
        minW: 470,
        goals: GOALS,
        steps: STEPS,
        countIndex: 2,
        countUnit: '',
        legend: [
            { tone: 'ok', text: '단독 · 공유 — 읽어도 되는 복사본' },
            { tone: 'warn', text: '수정됨 — 최신 값은 여기' },
            { tone: 'calm', text: '무효 — 쓸 수 없는 복사본' }
        ],

        /**
         * 코어 둘의 캐시 라인 상태(I · E · S · M)와 메인 메모리 값을 그린다. 동작 중인 코어는 떠오르고 메시지가 뜨며, 무효화된 쪽에는 X 를 겹친다.
         * 메모리 선은 bus(없으면 act) 코어에서만 켜고, peer 단계는 코어 0 에서 코어 1 로 가는 선을 긋는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var bus = step.bus === undefined ? step.act : step.bus;
            var peerY = CORE[0].cy + k.u(14);

            CORE.forEach(function (c, i) {
                var live = bus === i;
                k.link(svg, {
                    x1: c.cx, y1: c.cy + c.hh + c.body + k.u(76),
                    x2: MEM.cx + (i === 0 ? -34 : 34), y2: MEM.cy - MEM.hh * 0.8,
                    arrow: live ? 'end' : 'none', head: 9,
                    tone: live ? 'accent' : 'calm',
                    w: live ? 2.8 : 2, op: live ? 0.9 : 0.26,
                    dash: live ? null : '7 6',
                    t: live ? t : undefined, ring: live
                });
            });

            CORE.forEach(function (c, i) {
                var st = step.c[i][0], val = step.c[i][1];
                var info = STATE[st];
                var live = step.act === i;
                var rise = live ? 9 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                var y = c.cy - rise;

                k.box(svg, {
                    cx: c.cx, cy: c.cy, hw: c.hw, hh: c.hh, body: c.body,
                    tone: info.tone, state: st === 'I' ? 'idle' : (live ? 'now' : 'done'),
                    rise: rise
                });
                k.icon(svg, {
                    x: c.cx, y: y - k.u(15), kind: 'chip', size: 13, op: st === 'I' ? 0.35 : 0.85
                });
                k.text(svg, {
                    x: c.cx, y: y + k.u(11), text: c.name, size: 10.5, bold: true, dim: st === 'I'
                });

                var lw = k.textW('X = 30  M', 9.5) * 1.12 + 24, lh = k.u(30);
                var ly = c.cy + c.hh + c.body + k.u(16);
                k.cell(svg, {
                    x: c.cx - lw / 2, y: ly, w: lw, h: lh, r: 4,
                    tone: info.tone, state: st === 'I' ? 'idle' : (live ? 'now' : 'done')
                });
                k.text(svg, {
                    x: c.cx, y: ly + lh / 2,
                    text: 'X = ' + (val === null ? '—' : val) + '  ' + st,
                    size: 9.5, bold: true, dim: st === 'I'
                });
                k.text(svg, {
                    x: c.cx, y: ly + lh + k.u(14),
                    text: info.text + '(' + st + ')', size: 9.5,
                    tone: st === 'I' ? undefined : info.tone, dim: st === 'I', plate: true
                });
            });

            if (step.peer) {
                k.link(svg, {
                    x1: CORE[0].cx + CORE[0].hw + k.u(8), y1: peerY,
                    x2: CORE[1].cx - CORE[1].hw - k.u(8), y2: peerY,
                    arrow: 'end', head: 9, tone: step.peer, w: 2.8, op: 0.9, t: t, ring: step.peer
                });
            }

            if (step.msg) {
                k.text(svg, {
                    x: 0, y: step.peer ? peerY - k.u(20) : MEM.cy - MEM.hh - k.u(42),
                    text: step.msg, size: 9.5, bold: true,
                    tone: step.msg === '무효화 신호' ? 'bad' : 'accent', plate: true
                });
            }

            var stale = isStale(step);
            k.box(svg, {
                cx: MEM.cx, cy: MEM.cy, hw: MEM.hw, hh: MEM.hh, body: MEM.body,
                tone: stale ? 'bad' : 'calm', state: 'done'
            });
            k.icon(svg, { x: MEM.cx, y: MEM.cy - k.u(15), kind: 'stack', size: 13, op: 0.85 });
            k.text(svg, { x: MEM.cx, y: MEM.cy + k.u(11), text: '메인 메모리', size: 10.5, bold: true });
            var memText = k.text(svg, {
                x: MEM.cx, y: MEM.cy + MEM.hh + MEM.body + k.u(36),
                text: memLabel(step),
                size: 9.5, tone: stale ? 'bad' : undefined, plate: true
            });
            if (prev && memLabel(prev) !== memLabel(step)) k.mark(memText, 'label');

            CORE.forEach(function (c, i) {
                if (step.c[i][0] !== 'I' || step.key === 'init') return;
                var ly = c.cy + c.hh + c.body + k.u(16) + k.u(15);
                k.fxCross(svg, { cx: c.cx, cy: ly, r: 13 });
            });

            if (step.msg === '무효화 신호') {
                k.fx(svg, { cx: CORE[1].cx, cy: CORE[1].cy + CORE[
                    1
                ].hh + CORE[1].body + k.u(31), r: 24,
                    kind: 'burst', tone: 'bad' });
            }
        }
    });
})();