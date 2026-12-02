/**
 * 백업 / 복구(WAL) — 2.5D 시각화
 *
 * WAL 로그 · 메모리 · 데이터 파일 세 곳에 변경이 기록되는 순서와 장애 뒤 재생을 따라간 뒤,
 * 아래 시간선에서 베이스 백업과 WAL 아카이브로 원하는 시점까지 되돌린다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var Y = -60, HW = 60, HH = 25, BODY = 32;

    var STORE = [
        { id: 'wal', cx: -215, name: 'WAL 로그', icon: 'file', tone: 'accent' },
        { id: 'mem', cx: 0, name: '메모리', icon: 'chip', tone: 'calm' },
        { id: 'file', cx: 215, name: '데이터 파일', icon: 'disk', tone: 'ok' }
    ];

    var TL_Y = 165, TL_X0 = -208, TL_DX = 58, TL_HW = 24, TL_HH = 11, TL_BODY = 13;

    var F1 = [
        ['x = 1', 'calm'],
        ['y = 5', 'calm']
    ];

    var F2 = [
        ['x = 2', 'ok'],
        ['y = 5', 'calm']
    ];

    var W2 = [
        ['T1 x:1→2', 'accent'],
        ['T2 y:5→9', 'accent']
    ];

    var W3 = W2.concat([['T1 COMMIT', 'ok']]);

    var GOALS = [
        '데이터 파일보다 로그를 먼저 쓰는 이유',
        '커밋이 로그를 디스크에 쓰면 끝나는 이유',
        '장애가 나도 로그를 재생해 복구하는 과정',
        '베이스 백업과 WAL 로 원하는 시점까지 되돌리는 방법'
    ];

    var STEPS = [
        {
            key: 'init', name: '시작', kind: '원리', goal: 0,
            title: '로그를 먼저 쓰는 곳, WAL',
            body: '<code>WAL</code>(Write-Ahead Logging)은 데이터 페이지를 디스크에 쓰기 전에 그 변경 내용을 로그에 먼저 '
                + '기록하는 방식입니다. 메모리, WAL 로그, 데이터 파일 세 곳에서 <code>x = 1</code> 이 <code>x = 2</code> '
                + '로 바뀌는 과정을 봅니다. 값은 설명을 위한 예시입니다.',
            hot: 'wal', mem: [], wal: [], file: F1,
            hud: [
                ['WAL 로그', '비어 있음', ''],
                ['데이터 파일', 'x = 1 · y = 5', ''],
                ['메모리', '비어 있음', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '데이터 파일을 여기저기 쓰는 대신 로그를 순서대로 이어 붙이면 커밋이 빨라지고, 장애가 나도 로그로 복구할 수 있습니다.'
            },
            wide: true
        },
        {
            key: 'change', name: '변경', kind: '원리', goal: 0,
            title: '메모리 페이지와 로그 레코드가 만들어집니다',
            body: 'T1 이 <code>x = 2</code>, T2 가 <code>y = 9</code> 로 바꾸면 메모리의 페이지가 바뀌고 각 변경을 '
                + '설명하는 로그 레코드가 만들어집니다. 디스크의 데이터 파일은 아직 옛 값이고, 바뀐 메모리 페이지를 더티 페이지라고 합니다.',
            hot: 'mem',
            mem: [['x = 2 (더티)', 'warn'], ['y = 9 (더티)', 'warn']],
            wal: W2, file: F1,
            hud: [
                ['WAL 로그', '레코드 2건', ''],
                ['데이터 파일', 'x = 1 · y = 5', ''],
                ['메모리', '더티 페이지 2개', 'warn']
            ],
            deltas: [
                ['+', '메모리: x · y 더티 페이지'],
                ['+', 'WAL: T1 · T2 레코드'],
                ['-', '데이터 파일은 아직 그대로']
            ]
        },
        {
            key: 'commit', name: '커밋', kind: '원리', goal: 1,
            title: '커밋은 로그가 디스크에 닿으면 끝납니다',
            body: 'T1 이 <code>COMMIT</code> 하면 커밋 레코드까지 WAL 을 디스크에 기록(flush)하고, 그것이 끝나야 커밋이 '
                + '완료되었다고 응답합니다. 로그는 순서대로 이어 붙이는 쓰기라 부담이 작고, 데이터 파일은 이 시점에 쓰지 않아도 됩니다.',
            hot: 'wal',
            mem: [['x = 2 (더티)', 'warn'], ['y = 9 (더티)', 'warn']],
            wal: W3, file: F1, flow: ['mem', 'wal', 'flush'],
            hud: [
                ['WAL 로그', 'COMMIT 기록됨', 'good'],
                ['데이터 파일', '아직 옛 값', 'warn'],
                ['메모리', '더티 페이지 2개', 'warn']
            ],
            deltas: [
                ['+', 'WAL: T1 COMMIT 을 디스크에 기록'],
                ['~', 'T1 커밋 완료 응답']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '기본 설정(synchronous_commit = on)에서는 WAL 이 디스크에 닿은 뒤에야 커밋이 끝납니다.'
            }
        },
        {
            key: 'crash', name: '장애', kind: '함정', goal: 2,
            title: '서버가 갑자기 꺼집니다',
            body: '전원 장애나 비정상 종료로 서버가 꺼지면 메모리의 변경이 사라집니다. 데이터 파일은 옛 값이지만 T1 의 커밋은 WAL 에 남아 있습니다. '
                + 'WAL 이 없었다면 커밋한 T1 의 변경이 사라졌을 것입니다.',
            hot: null, dead: true, mem: [['(사라짐)', 'bad']], wal: W3, file: F1,
            hud: [
                ['WAL 로그', '디스크에 남음', 'good'],
                ['데이터 파일', 'x = 1 · y = 5', ''],
                ['메모리', '사라짐', 'bad']
            ],
            deltas: [
                ['-', '메모리의 더티 페이지 2개 소실'],
                ['+', '디스크의 WAL 은 그대로']
            ],
            wide: true
        },
        {
            key: 'replay', name: '재생', kind: '원리', goal: 2,
            title: '재시작하면 WAL 을 재생합니다',
            body: '재시작하면 마지막 체크포인트가 가리키는 지점부터 WAL 을 재생합니다. 커밋 기록이 있는 T1 의 <code>x:1→2</code> 는 '
                + '결과에 남고, 커밋 기록이 없는 T2 의 <code>y:5→9</code> 는 보이지 않습니다. 설명을 위해 커밋된 것만 재생하는 것으로 '
                + '단순화했습니다.',
            hot: 'mem',
            mem: [['x = 2', 'ok'], ['y = 5', 'calm']],
            wal: [['T1 x:1→2', 'ok'], ['T2 y:5→9', 'calm'], ['T1 COMMIT', 'ok']],
            file: F1, flow: ['wal', 'mem', 'redo'], skip: 1,
            hud: [
                ['WAL 로그', '재생 중', 'good'],
                ['데이터 파일', 'x = 1 · y = 5', ''],
                ['메모리', 'x = 2 · y = 5', 'good']
            ],
            deltas: [
                ['~', 'x: 1 → 2 (T1 복원)'],
                ['-', 'y 는 5 그대로 (T2 미커밋)']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '실제 PostgreSQL 은 로그를 모두 재생한 뒤 커밋되지 않은 변경을 MVCC 규칙으로 보이지 않게 둡니다.'
            }
        },
        {
            key: 'checkpoint', name: '체크포인트', kind: '원리', goal: 2,
            title: '체크포인트가 데이터 파일을 따라잡습니다',
            body: '나중에 체크포인트가 메모리의 페이지를 데이터 파일에 기록해 <code>x = 2</code> 가 디스크 데이터 파일에도 반영됩니다. '
                + '체크포인트의 재생 시작 지점보다 앞선 WAL 은 복구에 필요 없어져 재활용하거나 지울 수 있습니다.',
            hot: 'file',
            mem: [['x = 2', 'ok'], ['y = 5', 'calm']],
            wal: [['T1 x:1→2', 'ok'], ['T2 y:5→9', 'calm'], ['T1 COMMIT', 'ok']],
            file: F2, flow: ['mem', 'file', '체크포인트'],
            hud: [
                ['WAL 로그', '앞부분 재활용 가능', ''],
                ['데이터 파일', 'x = 2 · y = 5', 'good'],
                ['메모리', 'x = 2 · y = 5', '']
            ],
            deltas: [
                ['~', '데이터 파일 x: 1 → 2'],
                ['+', '체크포인트 앞의 WAL 은 불필요']
            ]
        },
        {
            key: 'archive', name: 'WAL 아카이브', kind: '함정', goal: 3,
            title: '베이스 백업 뒤로 WAL 을 계속 보관합니다',
            body: 't0 에 받은 <code>베이스 백업</code> 뒤로 서버가 채운 WAL 을 안전한 곳에 계속 보관(아카이브)합니다. t5 에 실수로 '
                + '중요한 행을 <code>DELETE</code> 했고, 이 DELETE 도 WAL 에 기록되어 복제 서버에도 그대로 전파됩니다. 시간 눈금은 '
                + '설명을 위한 값입니다.',
            hot: 't5',
            mem: [['x = 2', 'ok'], ['y = 5', 'calm']],
            wal: [['T1 x:1→2', 'ok'], ['T2 y:5→9', 'calm'], ['T1 COMMIT', 'ok']],
            file: F2, tl: { acc: 5, tgt: -1, rep: -1 },
            hud: [
                ['베이스 백업', 't0', 'good'],
                ['WAL 아카이브', 't1 ~ t7', 'good'],
                ['사고', 't5 DELETE', 'bad']
            ],
            deltas: [
                ['+', 'WAL 이 끊기지 않고 이어져야 재생 가능'],
                ['-', '복제로는 실수를 되돌릴 수 없다']
            ]
        },
        {
            key: 'pitr', name: 'PITR', kind: '원리', goal: 3,
            title: '목표 시점에서 재생을 멈춥니다',
            body: 'PITR 은 베이스 백업을 복원한 뒤 아카이브한 WAL 을 차례로 재생하다 복구 목표인 <code>t4</code> 에서 멈춥니다. t5 의 '
                + 'DELETE 는 재생되지 않아 사고 직전 상태로 돌아옵니다. 베이스 백업 주기와 WAL 보관 기간이 어디까지 되돌릴 수 있는지를 정합니다.',
            hot: 't4',
            mem: [['x = 2', 'ok'], ['y = 5', 'calm']],
            wal: [['T1 x:1→2', 'ok'], ['T2 y:5→9', 'calm'], ['T1 COMMIT', 'ok']],
            file: F2, tl: { acc: 5, tgt: 4, rep: 4 },
            hud: [
                ['복원', 't0 베이스 백업', 'good'],
                ['재생', 't1 ~ t4', 'good'],
                ['t5 DELETE', '재생 안 함', 'good']
            ],
            deltas: [
                ['~', '복구 상태: t0 → t4 (사고 직전)'],
                ['+', '목표는 시각이나 트랜잭션 번호로 지정']
            ]
        }
    ];

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '백업 / 복구(WAL)',
        pad: 40,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: 'WAL — 먼저 쓰는 로그' },
            { tone: 'ok', text: '커밋됨 · 반영됨' },
            { tone: 'warn', text: '더티 · 재생 구간' },
            { tone: 'bad', text: '장애 · 사고' }
        ],

        /**
         * 메모리 · WAL 로그 · 데이터 파일 세 상자와 그 안의 기록을 그리고, 7 · 8 단계에서는
         * 아래에 베이스 백업(t0)과 WAL 아카이브(t1~t7) 시간선을 그려 사고와 복구 목표를 표시한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var byId = {};
            STORE.forEach(function (s) {
                byId[s.id] = s;
            });

            if (step.flow) {
                var from = byId[step.flow[0]], to = byId[step.flow[1]];
                var dir = to.cx > from.cx ? 1 : -1;
                var mid = (from.cx + to.cx) / 2;
                k.link(svg, {
                    x1: from.cx + dir * (HW + 8), y1: Y + 14, x2: to.cx - dir * (HW + 8),
                    y2: Y + 14,
                    arrow: 'end', head: 9, tone: 'accent', w: 2.8, op: 0.9,
                    t: k.ez(k.seg(t, 0.1, 0.9)), ring: 'accent'
                });
                k.text(svg, {
                    x: mid, y: Y - HH - k.u(8), text: step.flow[2], size: 9, bold: true,
                    tone: 'accent', plate: true
                });
            }

            STORE.forEach(function (s) {
                var on = step.hot === s.id;
                var dead = s.id === 'mem' && step.dead;
                var tone = dead ? 'bad' : s.tone;
                var state = on ? 'now' : (step.tl ? 'idle' : 'done');
                k.box(svg, {
                    cx: s.cx, cy: Y, hw: HW, hh: HH, body: BODY, tone: tone, state: state
                });
                k.icon(svg, {
                    x: s.cx, y: Y - k.u(12), kind: s.icon, size: 13,
                    op: state === 'idle' ? 0.4 : 0.85
                });
                k.text(svg, {
                    x: s.cx, y: Y + k.u(11), text: s.name, size: 10.5, bold: true,
                    dim: state === 'idle'
                });

                var top = Y + HH + BODY + k.u(16);
                var chips = step[s.id] || [];
                var half = Math.max.apply(null, [HW].concat(chips.map(function (c) {
                    return k.textW(c[0], 8.5) / 2 + k.textW('가', 8.5) * 0.6;
                })));
                chips.forEach(function (c, i) {
                    var cy = top + i * k.u(26);
                    k.cell(svg, {
                        x: s.cx - half, y: cy, w: half * 2, h: k.u(20), r: 4,
                        tone: c[1], state: state === 'idle' ? 'idle' : 'now'
                    });
                    var label = k.text(svg, {
                        x: s.cx, y: cy + k.u(10), text: c[0], size: 8.5, bold: true,
                        dim: state === 'idle'
                    });
                    if ((step.skip === i && s.id === 'wal')
                        || JSON.stringify(prev && prev[s.id]
                            || []).indexOf(JSON.stringify(c)) < 0) k.mark(label, 'label');
                });
            });

            if (step.dead) {
                k.fx(svg, { cx: 0, cy: Y + 10, r: 30, kind: 'burst', tone: 'bad' });
                k.fxCross(svg, { cx: 0, cy: Y + 10, r: 14 });
            }

            if (!step.tl) return;
            var tl = step.tl;

            /**
             * 시간선 칸 i 의 가운데 x.
             *
             * @param i 칸 번호 (t0 ~ t7)
             * @returns 가운데 x
             */
            function cx(i) {
                return TL_X0 + i * TL_DX;
            }
            for (var i = 0; i < 8; i++) {
                var tone = i === 0 ? 'accent'
                    : (i === tl.acc ? 'bad' : (i <= tl.rep ? 'warn' : 'ok'));
                var st = step.hot === 't' + i ? 'now'
                    : (tl.rep >= 0 && i > tl.rep && i !== tl.acc ? 'idle' : 'done');
                k.box(svg, {
                    cx: cx(i), cy: TL_Y, hw: TL_HW, hh: TL_HH, body: TL_BODY, tone: tone, state: st
                });
                k.text(svg, {
                    x: cx(i), y: TL_Y + k.u(2), text: 't' + i, size: 8.5, bold: true,
                    dim: st === 'idle'
                });
            }
            var under = TL_Y + TL_HH + TL_BODY + k.u(14);
            k.text(svg, {
                x: cx(0) - TL_HW, y: under, text: '베이스 백업', size: 8.5, bold: true, anchor: 'start',
                tone: 'accent'
            });
            k.text(svg, {
                x: cx(4), y: under, text: 'WAL 아카이브', size: 8.5, bold: true, tone: 'ok'
            });
            var near = tl.tgt >= 0;
            k.text(svg, {
                x: cx(tl.acc) - (near ? 8 : 0), y: TL_Y - TL_HH - k.u(16),
                text: '사고', size: 8.5, bold: true,
                anchor: near ? 'start' : 'middle', tone: 'bad'
            });
            if (near) {
                k.text(svg, {
                    x: cx(tl.tgt) + 8, y: TL_Y - TL_HH - k.u(16),
                    text: '복구 목표', size: 8.5, bold: true,
                    anchor: 'end', tone: 'warn'
                });
                k.fx(svg, { cx: cx(tl.tgt), cy: TL_Y, r: 26, kind: 'spot', tone: 'warn' });
            } else {
                k.fx(svg, { cx: cx(tl.acc), cy: TL_Y, r: 26, kind: 'burst', tone: 'bad' });
            }

        }
    });
})();