/**
 * ROS2 노드와 토픽 — 2.5D 시각화
 *
 * 발행 노드, 토픽, 구독 노드를 한 줄로 놓고 메시지가 토픽을 거쳐 콜백까지 흐르는 모습을 따라간다.
 * 구독자가 느릴 때 큐에서 오래된 메시지가 밀려나는 것과, 구독자가 늘거나 타입이 다를 때를 이어서 본다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HW = 112, HH = 30, BODY = 30;
    var SUB_IDS = ['S1', 'S2', 'S3'];
    var SLOT_H = 34, SLOT_Y = 178;
    var DEPTH = 3, SENT = 5;

    var NODES = {
        P: { name: 'lidar_node', note: '발행', tone: 'warn', cx: -300, cy: 0 },
        T: { name: '/scan', note: 'LaserScan', tone: 'calm', cx: -20, cy: 0 },
        S1: { name: 'slam_node', note: '구독', tone: 'accent', cx: 260, cy: 0 },
        S2: { name: 'obstacle_node', note: '구독', tone: 'accent', cx: 260, cy: 150 },
        S3: { name: 'log_node', note: '구독', tone: 'bad', cx: 260, cy: -150 }
    };

    var GOALS = [
        '같은 이름 · 타입 · QoS 로 만든 발행자와 구독자를 DDS 디스커버리가 잇는 방식',
        '발행한 메시지가 구독자 콜백으로 전달되는 흐름',
        '구독자가 느릴 때 큐가 손실을 정하는 방식',
        '한 토픽에 여러 노드가 붙어도 타입이 맞아야 연결된다는 것'
    ];

    var STEPS = [
        {
            key: 'intro', name: '개요', kind: '원리', goal: 0,
            title: '노드는 토픽으로 말합니다',
            body: 'ROS 2 는 로봇 소프트웨어를 노드(node)라는 작은 프로그램으로 나눕니다. 노드끼리 데이터를 주고받는 가장 '
                + '기본적인 방법이 토픽(topic)입니다. 토픽은 <code>이름 + 메시지 타입</code> 이고, 라이다 노드가 '
                + '<code>/scan</code> 으로 거리 데이터를 내보내면 SLAM 노드가 받습니다.',
            on: [], subs: 1, wired: false,
            hud: [
                ['발행 노드', 'lidar_node', ''],
                ['토픽', '/scan', ''],
                ['구독 노드', 'slam_node', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '발행자는 누가 받는지 지정하지 않고 토픽에 내보낼 뿐입니다. 받는 쪽도 누가 보냈는지 몰라도 됩니다.'
            },
            wide: true
        },
        {
            key: 'create', name: '발행 · 구독 생성', kind: '원리', goal: 0,
            title: '양쪽이 같은 이름과 타입으로 만듭니다',
            body: 'lidar_node 는 <code>create_publisher(LaserScan, "/scan", 10)</code> 로 발행자를 '
                + '만듭니다. 마지막 인자 10 은 메시지를 쌓아 둘 큐의 크기(history depth)입니다. slam_node 는 같은 이름과 타입으로 '
                + '구독자를 만들고, 메시지가 올 때 호출될 콜백을 함께 등록합니다.',
            on: ['P', 'S1'], subs: 1, wired: false,
            notes: { P: ['publisher 생성', 'warn'], S1: ['subscription 생성', 'accent'] },
            hud: [
                ['발행자', '생성됨', 'good'],
                ['구독자', '생성됨', 'good'],
                ['연결', '아직', '']
            ],
            deltas: [
                ['+', '/scan 에 발행자 등록'],
                ['+', '/scan 구독 등록, 콜백 대기']
            ]
        },
        {
            key: 'discover', name: '디스커버리', kind: '원리', goal: 0,
            title: 'DDS 가 둘을 찾아 잇습니다',
            body: '통신 계층인 DDS 가 디스커버리로 같은 토픽 이름과 같은 타입을 가진 발행자와 구독자를 서로 찾아 연결합니다. '
                + '기본 디스커버리에는 ROS 1 의 ROS master 같은 중앙 마스터가 필요 없습니다. 두 쪽의 QoS 설정도 호환돼야 합니다.',
            on: ['T'], subs: 1, wired: true, notes: { T: ['DDS 디스커버리', 'accent'] },
            hud: [
                ['발행자', '1 개', 'good'],
                ['구독자', '1 개', 'good'],
                ['연결', 'DDS 디스커버리', 'good']
            ],
            deltas: [
                ['+', '이름 · 타입 · QoS 가 맞으면 연결'],
                ['-', '중앙 마스터 없음']
            ]
        },
        {
            key: 'publish', name: '발행과 콜백', kind: '원리', goal: 1,
            title: 'publish 하면 콜백이 호출됩니다',
            body: 'lidar_node 가 측정값을 만들 때마다 <code>publish</code> 를 부릅니다. 메시지는 토픽을 거쳐 구독자에게 '
                + '전달되고 slam_node 의 콜백이 호출됩니다. 발행자는 응답을 기다리지 않습니다. 토픽은 한 방향 데이터 흐름이라 '
                + '요청에 대한 응답이라는 개념이 없습니다.',
            on: ['P'], subs: 1, wired: true, flow: 1,
            notes: { P: ['publish(scan #1)', 'warn'], S1: ['callback(scan #1)', 'ok'] },
            hud: [
                ['발행', 'scan #1', ''],
                ['수신', 'scan #1', 'good'],
                ['응답', '없음', '']
            ],
            deltas: [
                ['+', '콜백 호출: scan #1'],
                ['-', '발행자는 응답을 기다리지 않음']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '센서 값처럼 계속 흐르는 데이터는 토픽에 맞습니다. 요청과 응답이 필요하면 서비스나 액션을 씁니다.'
            }
        },
        {
            key: 'queue', name: '느린 구독자', kind: '트레이드오프', goal: 2,
            title: '구독자가 느리면 오래된 메시지가 밀립니다',
            body: '처리 속도가 발행 속도보다 느리면 메시지가 큐에 쌓입니다. 기본 이력은 KEEP_LAST 라서 '
                + '큐 크기(depth)가 3 이면 1, 2, 3 이 가득 찬 뒤 4 가 오면 가장 오래된 1 을, 5 가 오면 2 를 '
                + '버립니다. RELIABLE 이어도 발행자는 막히지 않고 구독자 쪽에서 오래된 것이 밀려납니다.',
            on: ['S1'], subs: 1, wired: true, flow: SENT, queue: true,
            notes: { S1: ['콜백이 느림', 'accent'] },
            hud: [
                ['큐 크기', String(DEPTH), ''],
                ['큐', '#3 #4 #5', 'warn'],
                ['폐기', '#1 #2', 'bad']
            ],
            deltas: [
                ['-', '메시지 1, 2 는 영영 받지 못함'],
                ['+', '발행자는 막히지 않음']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '하나도 놓치면 안 되는 데이터라면 큐 크기를 늘리거나 QoS 를 조정하고 콜백 처리 시간을 줄여야 합니다.'
            }
        },
        {
            key: 'many', name: '구독자 추가', kind: '원리', goal: 3,
            title: '구독자가 늘어도 발행 코드는 그대로입니다',
            body: '토픽은 일대일이 아닙니다. 장애물 회피용 obstacle_node 가 /scan 을 추가로 구독해도 발행 쪽 코드는 한 줄도 '
                + '바꾸지 않습니다. 한 번 발행하면 같은 메시지가 구독자 모두에게 전달돼 콜백이 각각 호출됩니다. '
                + '노드 하나가 빠져도 나머지는 계속 동작합니다.',
            on: ['S2'], subs: 2, wired: true, flow: 1,
            notes: { S1: ['callback #1', 'ok'], S2: ['callback #1', 'ok'] },
            hud: [
                ['발행자', '1 개', ''],
                ['구독자', '2 개', 'good'],
                ['수신', '둘 다', 'good']
            ],
            deltas: [
                ['+', 'obstacle_node 구독 추가'],
                ['~', '발행은 한 번, 콜백은 두 번']
            ]
        },
        {
            key: 'mismatch', name: '타입 불일치', kind: '함정', goal: 3,
            title: '이름이 같아도 타입이 다르면 연결되지 않습니다',
            body: '어떤 노드가 <code>/scan</code> 을 String 타입으로 구독하면 LaserScan 발행자와 연결되지 않아 콜백이 호출되지 '
                + '않습니다. 오류 없이 데이터만 오지 않으니, 연결이 안 될 때는 <code>ros2 topic info /scan '
                + '--verbose</code> 로 양쪽 타입을 확인합니다.',
            on: ['S3'], subs: 3, wired: true,
            notes: { S3: ['String ≠ LaserScan', 'bad'] },
            hud: [
                ['토픽 타입', 'LaserScan', ''],
                ['구독 타입', 'String', 'bad'],
                ['연결', '안 됨', 'bad']
            ],
            deltas: [
                ['-', 'log_node 는 데이터를 받지 못함'],
                ['+', '타입은 양쪽을 맞춰야 함']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '이름이 같으니 연결됐으리라 짐작하기 쉽습니다. 타입 확인이 첫 번째 점검입니다.'
            }
        },
        {
            key: 'summary', name: '정리', kind: '원리', goal: 3,
            title: '토픽은 단방향 스트림입니다',
            body: '발행자와 구독자는 서로 존재에 의존하지 않고, 이름과 타입(과 QoS)만 맞으면 DDS 가 이어 줍니다. '
                + '그래서 노드를 더하거나 빼도 다른 노드의 코드는 그대로입니다. 대신 느린 구독자의 손실과 타입 불일치는 '
                + '직접 점검해야 합니다.',
            on: [], subs: 3, wired: true,
            hud: [
                ['토픽', '단방향 스트림', ''],
                ['구독자', 'N 개', 'good'],
                ['점검', '타입 · 큐', 'warn']
            ],
            deltas: [
                ['+', '발행자와 구독자는 서로를 몰라도 됨'],
                ['-', '타입 불일치와 큐 손실은 직접 확인']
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
     * 0 과 1 사이에서만 진행도를 돌려준다. 시작 전이나 끝난 뒤에는 고리를 그리지 않는다.
     *
     * @param p 진행도
     * @returns 진행 중이면 p, 아니면 undefined
     */
    function ringAt(p) {
        return p > 0 && p < 1 ? p : undefined;
    }

    /**
     * 블록 a 의 오른쪽 옆면에서 블록 b 의 왼쪽 옆면으로 가는 선의 양 끝.
     *
     * @param a 출발 블록
     * @param b 도착 블록
     * @returns 끝점 { x1, y1, x2, y2 }
     */
    function wire(a, b) {
        return { x1: a.cx + HW + 3, y1: a.cy, x2: b.cx - HW - 3, y2: b.cy };
    }

    /**
     * 진행도 t 에 구독 큐에 든 메시지와 밀려난 메시지. 메시지 n 은 t = n / SENT 에 도착한다.
     *
     * @param t 0~1 진행도
     * @returns { held: 큐에 든 번호(오래된 것부터), dropped: 밀려난 번호 }
     */
    function queueAt(t) {
        var held = [], dropped = [];
        for (var n = 1; n <= SENT; n++) {
            if (t < n / SENT - 1e-9) break;
            held.push(n);
            if (held.length > DEPTH) dropped.push(held.shift());
        }
        return { held: held, dropped: dropped };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'ROS2 노드와 토픽',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'warn', text: '발행 노드' },
            { tone: 'accent', text: '구독 노드' },
            { tone: 'ok', text: '콜백으로 전달된 메시지' },
            { tone: 'bad', text: '연결 안 됨 · 폐기' }
        ],

        /**
         * 발행 노드, /scan 토픽, 구독 노드를 한 줄로 놓고 단계마다 구독 노드를 늘린다. 메시지는 선 위의 고리로 흐르고 구독 노드 아래에 콜백이 뜬다. 느린
         * 구독자 단계에서는 구독 큐와 밀려난 메시지를, 타입 불일치 단계에서는 끊어진 연결을 그린다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var subs = SUB_IDS.slice(0, step.subs);
            var ids = ['P', 'T'].concat(subs);
            var u = (t * step.flow) % 1;

            var pw = wire(NODES.P, NODES.T);
            k.link(svg, {
                x1: pw.x1, y1: pw.y1, x2: pw.x2, y2: pw.y2, w: 2.6, head: 9,
                tone: step.wired ? 'warn' : 'calm', op: step.wired ? 0.85 : 0.3,
                dash: step.wired ? null : '7 6',
                t: ringAt(u * 2), ring: 'warn', ringR: 6
            });
            subs.forEach(function (id) {
                var w = wire(NODES.T, NODES[id]);
                var bad = id === 'S3';
                var live = step.wired && !bad;
                var go = live && (step.queue ? id === 'S1' : true);
                k.link(svg, {
                    x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, w: 2.6, head: 9,
                    tone: bad ? 'bad' : (live ? 'accent' : 'calm'), arrow: bad ? 'none' : 'end',
                    op: live ? 0.85 : (bad ? 0.8 : 0.3), dash: live ? null : '7 6',
                    t: go ? ringAt(u * 2 - 1) : undefined, ring: 'ok', ringR: 6
                });
            });

            var notes = [];
            ids.forEach(function (id) {
                var n = NODES[id];
                var state = stateOf(step, id);
                var rise = state === 'now' ? 9 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                var y = n.cy - rise;
                var over = step.notes && step.notes[id];
                var was = prev && prev !== step && prev.notes && prev.notes[id];
                k.box(svg, {
                    cx: n.cx, cy: n.cy, hw: HW, hh: HH, body: BODY,
                    tone: n.tone, state: state, rise: rise
                });
                notes.push({
                    x: n.cx, y: y + 1, text: n.name, size: 9, bold: true, dim: state === 'idle',
                    plate: false
                });
                notes.push({
                    x: n.cx, y: n.cy + HH + BODY + 34, text: over ? over[0] : n.note, size: 9,
                    plate: true,
                    tone: over ? over[1] : undefined, dim: !over && state === 'idle',
                    pin: over ? (!was || was[0] !== over[0]) : !!was
                });
            });

            var pin = [];
            if (step.queue) {
                var S1 = NODES.S1;
                var q = queueAt(t);
                var sw = k.textW('#' + SENT, 9) + 18, pitch = sw + 6;
                for (var i = 0; i < DEPTH; i++) {
                    var item = q.held[i], sx = S1.cx + (i - 1) * pitch;
                    k.cell(svg, {
                        x: sx - sw / 2, y: SLOT_Y - SLOT_H / 2, w: sw, h: SLOT_H, r: 5,
                        tone: item ? 'warn' : 'calm', state: item ? 'now' : 'idle'
                    });
                    if (item) {
                        k.text(svg, { x: sx, y: SLOT_Y, text: '#' + item, size: 9, bold: true });
                    }
                }
                var dropX = S1.cx - 2.5 * pitch - 14;
                q.dropped.forEach(function (d, di) {
                    var dx = dropX - di * pitch;
                    k.cell(svg, {
                        x: dx - sw / 2, y: SLOT_Y - SLOT_H / 2, w: sw, h: SLOT_H, r: 5, tone: 'bad',
                        state: 'now'
                    });
                    k.text(svg, {
                        x: dx, y: SLOT_Y, text: '#' + d, size: 9, bold: true, tone: 'bad'
                    });
                });
                pin.push(k.text(svg, {
                    x: S1.cx, y: SLOT_Y - 40, text: '구독 큐 (depth ' + DEPTH + ')', size: 9, dim: true
                }));
                if (q.dropped.length) {
                    pin.push(k.text(svg, {
                        x: dropX - (q.dropped.length - 1) * pitch / 2, y: SLOT_Y + 42, text: '폐기',
                        size: 9, bold: true, tone: 'bad'
                    }));
                }
            }

            notes.forEach(function (n) {
                var node = k.text(svg, {
                    x: n.x, y: n.y, text: n.text, size: n.size, bold: n.bold, tone: n.tone,
                    dim: n.dim, plate: n.plate
                });
                if (n.pin) k.mark(node, 'label');
            });
            pin.forEach(function (node) {
                k.mark(node, 'label');
            });

            if (step.subs === 3) {
                var bw = wire(NODES.T, NODES.S3);
                var mx = (bw.x1 + bw.x2) / 2, my = (bw.y1 + bw.y2) / 2;
                if (step.on.indexOf('S3') >= 0) k.fx(svg, {
                    cx: mx, cy: my, r: 11, kind: 'burst', tone: 'bad'
                });
                k.fxCross(svg, { cx: mx, cy: my, r: 7 });
            }
        }
    });
})();