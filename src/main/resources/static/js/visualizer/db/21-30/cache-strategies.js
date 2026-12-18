/**
 * 캐시 전략 — 2.5D 시각화
 *
 * 앱 · 캐시 · DB 세 원 사이로 읽기와 쓰기 요청이 오가는 모습을 보여 준다. 같은 요청 순서(읽기 · 읽기 · 쓰기 ·
 * 읽기 · 읽기 · 쓰기 · 읽기 · 읽기)를 캐시 없음, cache-aside, TTL만 쓰기, write-through, write-back으로
 * 처리할 때 DB 접근 횟수와 낡은 값이 어떻게 달라지는지 따라간다. 계산은 파이썬 예제와 같은 규칙이다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var OPS = 'RRWRRWRR';
    var TTL = 5;

    var APP = { x: 0, y: -100, r: 24 };
    var CACHE = { x: -125, y: -30, r: 28 };
    var DB = { x: 125, y: -30, r: 28 };

    var NOTE_Y = 40,
        TITLE_Y = 70,
        GRAPH_X = -150,
        GRAPH_W = 300,
        BASE = 208,
        VS = 34;

    var POLICY_NAMES = {
        none: '캐시 없음',
        invalidate: 'cache-aside',
        ttl: 'TTL만',
        through: 'write-through',
        back: 'write-back'
    };

    var SUMMARY = ['none', 'invalidate', 'ttl', 'through', 'back'];
    var BAR_UNIT = 28,
        SUM_TITLE_Y = -92,
        SUM_Y = -60,
        SUM_DY = 30;

    /**
     * 정책 하나로 요청 순서 전체를 돌려 요청마다의 상태를 기록한다.
     *
     * @param policy none · invalidate · ttl · through · back
     * @returns 요청마다 { op, kind, db, cache, latest, stale, dirty, s } 배열과 마지막 플러시 값
     */
    function simulate(policy) {
        var db = 1, latest = 1, cache = null, age = 0, dirty = false;
        var s = { read: 0, write: 0, hit: 0, stale: 0 };
        var log = [];
        var i, op, kind, stale;
        for (i = 0; i < OPS.length; i++) {
            op = OPS.charAt(i);
            kind = 'write';
            stale = false;
            if (policy === 'ttl' && cache !== null) {
                age += 1;
                if (age >= TTL) cache = null;
            }
            if (op === 'R') {
                if (policy !== 'none' && cache !== null) {
                    kind = 'hit';
                    s.hit += 1;
                    stale = cache !== latest;
                    if (stale) s.stale += 1;
                } else {
                    kind = 'miss';
                    s.read += 1;
                    if (policy !== 'none') {
                        cache = db;
                        age = 0;
                    }
                }
            } else {
                latest += 1;
                if (policy === 'back') {
                    cache = latest;
                    dirty = true;
                } else {
                    db = latest;
                    s.write += 1;
                    if (policy === 'invalidate') cache = null;
                    if (policy === 'through') cache = latest;
                }
            }
            log.push({
                op: op, kind: kind, db: db, cache: cache, latest: latest, stale: stale,
                dirty: dirty,
                s: { read: s.read, write: s.write, hit: s.hit, stale: s.stale }
            });
        }
        return log;
    }

    var LOGS = {};
    SUMMARY.forEach(function (name) {
        LOGS[name] = simulate(name);
    });

    /**
     * 정책이 요청 순서 끝까지 일으키는 DB 접근 수(읽기 + 쓰기, write-back은 마지막 플러시 한 번 포함).
     *
     * @param name 정책 이름
     * @returns DB 접근 횟수
     */
    function totalAccess(name) {
        var last = LOGS[name][OPS.length - 1];
        return last.s.read + last.s.write + (last.dirty ? 1 : 0);
    }

    /**
     * 요청 upto번째까지 처리한 시점의 숫자를 HUD 항목으로 만든다.
     *
     * @param policy 정책 이름
     * @param upto 마지막으로 처리한 요청 번호
     * @param extra 세 번째 칸에 쓸 항목 [이름, 값, 색]
     * @returns HUD 항목 배열
     */
    function hudOf(policy, upto, extra) {
        var s = LOGS[policy][upto].s;
        return [
            ['DB 읽기 · 쓰기', s.read + ' · ' + s.write, ''],
            ['캐시 적중', s.hit + '번', s.hit > 0 ? 'good' : ''],
            extra
        ];
    }

    var GOALS = [
        '캐시를 읽는 쪽: cache-aside',
        '쓸 때 캐시를 맞추는 법과 낡은 값',
        '전략별 DB 접근 수와 트레이드오프'
    ];

    var STEPS = [
        {
            key: 'none', name: '캐시 없음', kind: '원리', goal: 0,
            title: '캐시 없이',
            body: '읽기 요청마다 앱이 DB까지 갑니다. 같은 값을 두 번 읽어도 DB를 두 번 거칩니다. '
                + '요청이 늘수록 DB가 병목이 되고, 이것이 캐시를 두는 이유입니다.',
            policy: 'none', upto: 1, note: '읽을 때마다 DB까지 간다',
            hud: hudOf('none', 1, ['캐시', '없음', ''])
        },
        {
            key: 'miss', name: '미스와 채움', kind: '원리', goal: 0,
            title: 'cache-aside: 미스',
            body: 'cache-aside는 앱이 직접 캐시를 다룹니다. 읽을 때 캐시를 먼저 보고, 없으면(미스) DB에서 '
                + '읽어 캐시에 채운 뒤 돌려줍니다. 첫 읽기는 캐시 → DB → 캐시를 모두 거쳐 오히려 더 깁니다.',
            policy: 'invalidate', upto: 0, note: '미스: 캐시에 없어 DB에서 읽어 채운다',
            hud: hudOf('invalidate', 0, ['캐시 값', 'v1', 'good'])
        },
        {
            key: 'hit', name: '적중', kind: '원리', goal: 0,
            title: 'cache-aside: 적중',
            body: '같은 값을 다시 읽으면 캐시에 있어서(적중) DB에 가지 않습니다. 캐시 적중률이 높을수록 '
                + 'DB 부담과 응답 시간이 함께 줄어듭니다.',
            policy: 'invalidate', upto: 1, note: '적중: 캐시에서 바로 돌려준다',
            hud: hudOf('invalidate', 1, ['DB 접근', '그대로', 'good'])
        },
        {
            key: 'invalidate', name: '쓰기와 무효화', kind: '원리', goal: 1,
            title: '쓸 때는 무효화',
            body: '값이 바뀌면 앱은 DB에 쓰고 캐시 항목을 지웁니다(무효화). 캐시를 갱신하지 않고 지우는 '
                + '이유는 다음 읽기가 미스로 최신 값을 다시 채우게 하는 편이 더 단순하고 안전해서입니다.',
            policy: 'invalidate', upto: 2, note: '쓰기: DB에 쓰고 캐시는 지운다',
            hud: hudOf('invalidate', 2, ['캐시 값', '삭제', ''])
        },
        {
            key: 'stale', name: '낡은 값', kind: '함정', goal: 1,
            title: '무효화를 빼먹으면',
            body: '쓸 때 캐시를 건드리지 않고 TTL(유효 시간)이 끝나기만 기다리면, 그 사이 읽기는 옛 값을 '
                + '돌려줍니다. 이 예에서는 TTL 5요청 동안 v1이 남아 두 번 낡은 값을 읽습니다.',
            policy: 'ttl', upto: 4, note: 'TTL만 믿으면 낡은 값을 읽는다',
            hud: hudOf('ttl', 4, ['낡은 값', LOGS.ttl[4].s.stale + '번', 'bad'])
        },
        {
            key: 'through', name: 'write-through', kind: '원리', goal: 1,
            title: 'write-through',
            body: 'write-through는 쓸 때 캐시와 DB를 함께 갱신합니다. 캐시가 항상 최신이라 읽기가 낡은 값을 '
                + '보지 않고 미스도 거의 없습니다. 대신 쓰기마다 두 곳을 거쳐 느려지고, 한 번도 읽히지 '
                + '않을 값도 캐시에 올라갑니다.',
            policy: 'through', upto: 5, note: '쓰기: 캐시와 DB를 함께 갱신한다',
            hud: hudOf('through', 5, ['낡은 값', '0번', 'good'])
        },
        {
            key: 'back', name: 'write-back', kind: '트레이드오프', goal: 2,
            title: 'write-back',
            body: 'write-back은 캐시에만 쓰고 DB 반영은 나중에 모아서 합니다. 쓰기가 가장 빠르고 DB 쓰기도 '
                + '합쳐지지만, 반영 전에 캐시가 죽으면 쓴 값을 잃습니다. 이 예에서 DB는 아직 v1이고 '
                + '캐시는 v3입니다.',
            policy: 'back', upto: 5, note: '쓰기: 캐시에만 쓰고 DB는 나중에',
            hud: hudOf('back', 5, ['DB 값', 'v' + LOGS.back[5].db + ' (뒤처짐)', 'warn'])
        },
        {
            key: 'summary', name: '전략 비교', kind: '트레이드오프', goal: 2,
            title: '전략 비교',
            body: '같은 요청 8개(읽기 6, 쓰기 2)를 처리할 때 DB 접근은 캐시 없음 8번, cache-aside 5번, '
                + 'write-through 3번, write-back 2번입니다. 빠를수록 일관성이나 안정성을 내줍니다. '
                + '인기 키가 만료되는 순간 요청이 한꺼번에 미스가 나 DB로 몰리는 것(스탬피드)도 조심합니다.',
            policy: 'none', upto: -1, note: '빠를수록 일관성이나 안정성을 내준다',
            hud: [
                ['가장 안전', 'cache-aside', 'good'],
                ['가장 빠름', 'write-back', 'warn'],
                ['위험', '낡은 값 · 유실', '']
            ]
        }
    ];

    /**
     * 마지막 단계: 전략별 DB 접근 수를 막대로 비교한다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    function drawSummary(svg, step, prev, t, k) {
        var i, e, len, y, total;
        k.text(svg, {
            x: 0, y: SUM_TITLE_Y, text: '요청 8개(읽기 6 · 쓰기 2)의 DB 접근 수', size: 10, bold: true
        });
        for (i = 0; i < SUMMARY.length; i++) {
            y = SUM_Y + i * SUM_DY;
            total = totalAccess(SUMMARY[i]);
            e = prev ? k.ez(k.seg(t, 0.1 + i * 0.1, 0.8 + i * 0.04)) : 1;
            len = total * BAR_UNIT * e;
            k.text(svg, {
                x: -92, y: y + 3, text: POLICY_NAMES[SUMMARY[i]], size: 10, anchor: 'end',
                bold: true
            });
            k.line(svg, {
                x1: -84, y1: y, x2: -84 + len, y2: y, w: 12, op: 0.85,
                tone: SUMMARY[i] === 'ttl' ? 'bad' : 'ok'
            });
            k.text(svg, {
                x: -84 + len + 8, y: y + 3, text: String(total), size: 10, anchor: 'start',
                bold: true, op: e
            });
        }
        k.text(svg, {
            x: 0, y: SUM_Y + SUMMARY.length * SUM_DY + 4, size: 9, bold: true, tone: 'bad',
            text: 'TTL만: 낡은 값 ' + LOGS.ttl[OPS.length - 1].s.stale + '번'
        });
        k.text(svg, {
            x: 0, y: SUM_Y + SUMMARY.length * SUM_DY + 40, text: step.note, size: 10, bold: true,
            tone: 'accent', op: prev && prev.note === step.note ? 1 : k.ez(k.seg(t, 0.4, 0.9))
        });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '캐시 전략',
        aspect: 1.3,
        minW: 500,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'ok', text: 'DB 값' },
            { tone: 'accent', text: '캐시 값' },
            { tone: 'bad', text: '낡은 값' }
        ],

        /**
         * 위에는 앱 · 캐시 · DB 원과 마지막 요청이 지나간 길을 그리고, 아래에는 요청마다 DB와 캐시의 버전을
         * 그래프로 그린다. 마지막 단계는 전략별 DB 접근 수를 막대로 비교한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, e, st, pst, c, v, up, prevUp, cacheOn, label, log, cur, was;

            if (step.upto < 0) {
                drawSummary(svg, step, prev, t, k);
                return;
            }
            log = LOGS[step.policy];
            cur = log[step.upto];
            was = prev && prev.upto >= 0 ? LOGS[prev.policy][prev.upto] : null;

            /**
             * 요청 번호를 그래프의 가로 좌표로 바꾼다.
             *
             * @param n 요청 번호 (0~7)
             * @returns 가로 좌표
             */
            function gx(n) {
                return GRAPH_X + (GRAPH_W * n) / (OPS.length - 1);
            }

            /**
             * 버전을 그래프의 세로 좌표로 바꾼다.
             *
             * @param ver 버전 (1~3)
             * @returns 세로 좌표
             */
            function gy(ver) {
                return BASE - ver * VS;
            }

            /**
             * 두 원 사이에 겹치지 않는 화살표 한 줄을 그린다. 같은 두 원 사이의 오가는 선은 옆으로 비껴 그린다.
             *
             * @param a 시작 원
             * @param b 끝 원
             * @param off 옆으로 비킬 거리
             * @param from 그려지기 시작하는 진행도
             * @param to 다 그려지는 진행도
             * @param tone 색
             * @param dash 점선 모양 (없으면 null)
             */
            function edge(a, b, off, from, to, tone, dash) {
                var dx = b.x - a.x, dy = b.y - a.y;
                var d = Math.sqrt(dx * dx + dy * dy);
                var ux = dx / d, uy = dy / d;
                var px = -uy * off, py = ux * off;
                var prog = prev ? k.ez(k.seg(t, from, to)) : 1;
                k.link(svg, {
                    x1: a.x + ux * a.r + px, y1: a.y + uy * a.r + py,
                    x2: b.x - ux * (b.r + 4) + px, y2: b.y - uy * (b.r + 4) + py,
                    tone: tone, t: prog, op: 0.85, arrow: 'end', dash: dash
                });
            }

            st = cur;
            if (st.op === 'R') {
                if (step.policy === 'none') {
                    edge(APP, DB, -6, 0, 0.5, 'accent', null);
                    edge(DB, APP, -6, 0.5, 1, 'ok', null);
                } else if (st.kind === 'hit') {
                    edge(APP, CACHE, -6, 0, 0.45, 'accent', null);
                    edge(CACHE, APP, -6, 0.5, 1, st.stale ? 'bad' : 'ok', null);
                } else {
                    edge(APP, CACHE, -6, 0, 0.2, 'accent', null);
                    edge(CACHE, DB, -6, 0.2, 0.45, 'accent', null);
                    edge(DB, CACHE, -6, 0.45, 0.7, 'ok', null);
                    edge(CACHE, APP, -6, 0.7, 0.95, 'ok', null);
                }
            } else if (step.policy === 'invalidate') {
                edge(APP, DB, -6, 0, 0.5, 'accent', null);
                edge(APP, CACHE, -6, 0.3, 0.7, 'bad', '4 3');
            } else if (step.policy === 'through') {
                edge(APP, CACHE, -6, 0, 0.4, 'accent', null);
                edge(CACHE, DB, -6, 0.4, 0.8, 'accent', null);
            } else if (step.policy === 'back') {
                edge(APP, CACHE, -6, 0, 0.5, 'accent', null);
                edge(CACHE, DB, -6, 0, 1, 'calm', '4 5');
            } else {
                edge(APP, DB, -6, 0, 0.5, 'accent', null);
            }

            k.circle(svg, { cx: APP.x, cy: APP.y, r: APP.r, tone: 'accent', w: 2 });
            k.text(svg, { x: APP.x, y: APP.y + 4, text: '앱', size: 11, bold: true });
            k.text(svg, {
                x: APP.x, y: APP.y - APP.r - 6, text: cur.op === 'R' ? '읽기' : '쓰기', size: 9,
                bold: true, tone: 'accent'
            });

            cacheOn = step.policy !== 'none';
            for (i = 0; i < 2; i++) {
                c = i === 0 ? CACHE : DB;
                v = i === 0 ? cur.cache : cur.db;
                if (i === 0 && !cacheOn) v = null;
                label = v === null ? '비움' : 'v' + v;
                if (i === 0 && !cacheOn) label = '없음';
                k.circle(svg, {
                    cx: c.x, cy: c.y, r: c.r, tone: i === 0 ? 'accent' : 'ok', w: 2,
                    op: i === 0 && !cacheOn ? 0.35 : 1
                });
                k.text(svg, {
                    x: c.x, y: c.y + 4, text: label, size: v === null ? 8 : 13, bold: v !== null,
                    dim: v === null, tone: i === 0 && cur.stale ? 'bad' : null
                });
                k.text(svg, {
                    x: c.x, y: c.y + c.r + 13, text: i === 0 ? '캐시' : 'DB', size: 10, bold: true
                });
                if (was) {
                    pst = i === 0 ? was.cache : was.db;
                    if (pst !== v) {
                        k.fx(svg, {
                            kind: 'pop', cx: c.x, cy: c.y, r: c.r + 6,
                            tone: i === 0 ? 'accent' : 'ok'
                        });
                    }
                }
            }
            if (cur.dirty && step.policy === 'back') {
                k.text(svg, {
                    x: CACHE.x, y: CACHE.y - CACHE.r - 8, text: 'DB에 미반영', size: 9, bold: true,
                    tone: 'warn'
                });
            }

            k.text(svg, {
                x: 0, y: NOTE_Y, text: step.note, size: 10, bold: true,
                tone: cur.stale || step.key === 'stale' ? 'bad' : 'accent',
                op: prev && prev.note === step.note ? 1 : k.ez(k.seg(t, 0.4, 0.9))
            });

            k.text(svg, {
                x: 0, y: TITLE_Y, text: '버전 · 점선은 최신 · 가로는 요청 (R 읽기, W 쓰기)', size: 10,
                bold: true
            });
            k.line(svg, {
                x1: GRAPH_X, y1: BASE + 2, x2: GRAPH_X + GRAPH_W, y2: BASE + 2, w: 1.5, op: 0.6
            });
            for (i = 0; i < OPS.length; i++) {
                k.text(svg, {
                    x: gx(i), y: BASE + 15, text: OPS.charAt(i), size: 9, bold: i <= step.upto,
                    dim: i > step.upto
                });
            }
            for (v = 1; v <= 3; v++) {
                k.text(svg, {
                    x: GRAPH_X - 16, y: gy(v) + 3, text: 'v' + v, size: 9, anchor: 'end', dim: true
                });
            }

            up = step.upto;
            prevUp = prev && prev.upto >= 0 && prev.policy === step.policy ? prev.upto : -1;
            for (i = 0; i <= up; i++) {
                e = i > prevUp ? k.ez(t) : 1;
                if (i > 0) {
                    k.line(svg, {
                        x1: gx(i - 1), y1: gy(log[i - 1].latest), x2: gx(i),
                        y2: gy(log[i - 1].latest), tone: 'calm', w: 1.2, dash: '4 4', op: e
                    });
                    k.line(svg, {
                        x1: gx(i), y1: gy(log[i - 1].latest), x2: gx(i), y2: gy(log[i].latest),
                        tone: 'calm', w: 1.2, dash: '4 4', op: e
                    });
                    k.line(svg, {
                        x1: gx(i - 1), y1: gy(log[i - 1].db), x2: gx(i), y2: gy(log[i - 1].db),
                        tone: 'ok', w: 2, op: e
                    });
                    k.line(svg, {
                        x1: gx(i), y1: gy(log[i - 1].db), x2: gx(i), y2: gy(log[i].db), tone: 'ok',
                        w: 2, op: e
                    });
                }
                k.circle(svg, { cx: gx(i), cy: gy(log[i].db), r: 3.4, tone: 'ok', w: 1.5, op: e });
                if (log[i].cache !== null) {
                    k.circle(svg, {
                        cx: gx(i), cy: gy(log[i].cache) - 9, r: 3.6, op: e, w: 1.5,
                        tone: log[i].stale ? 'bad' : 'accent'
                    });
                }
            }
        }
    });
})();