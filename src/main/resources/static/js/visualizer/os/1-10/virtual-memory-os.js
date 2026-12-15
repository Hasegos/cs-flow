/**
 * 페이지 교체 — 2.5D 시각화
 *
 * 프레임 세 칸에 참조열을 넣으며 폴트와 히트를 따라가고, 마지막에 FIFO · LRU · Optimal 의
 * 폴트 수를 견준다. 프레임 블록마다 그 순간 담긴 페이지가 붙는다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        { name: '프레임 0', x: -190, y: 0 },
        { name: '프레임 1', x: 0, y: 0 },
        { name: '프레임 2', x: 190, y: 0 }
    ];

    var LINKS = [[1, 2]];

    var GOALS = [
        '빈 프레임이 찬 뒤 페이지 폴트에서 교체가 일어나는 과정',
        '히트와 폴트에서 FIFO와 LRU가 다르게 고르는 이유',
        '같은 참조열에서 FIFO · LRU · Optimal 의 폴트 수 비교'
    ];

    var STEPS = [
        {
            key: 'step-0', name: '참조 7', kind: '원리', goal: 0,
            title: '참조 7',
            body: '참조열 7,0,1,2,0,3,0,4,2,3,0,3,2와 프레임 3개를 사용합니다. 첫 페이지 7은 폴트입니다.',
            from: 0, to: -1, values: ['7', '비어 있음', '비어 있음'], flow: 'page 7 · FAULT',
            hud: [
                ['현재', '프레임 0', ''],
                ['프레임', '7 · — · —', ''],
                ['페이지 폴트', '1', '']
            ]
        },
        {
            key: 'step-1', name: '참조 0·1', kind: '원리', goal: 0,
            title: '참조 0·1',
            body: '빈 프레임을 채워 누적 폴트가 3번이 됩니다.',
            from: 1, to: 2, values: ['7', '0', '1'], flow: 'page 0,1 · FAULT',
            hud: [
                ['현재', '프레임 2', ''],
                ['프레임', '7 · 0 · 1', ''],
                ['페이지 폴트', '3', '']
            ]
        },
        {
            key: 'step-2', name: '참조 2', kind: '원리', goal: 0,
            title: '참조 2',
            body: 'FIFO는 가장 먼저 들어온 7을 내보냅니다. LRU도 이 시점에는 7을 교체합니다.',
            from: 0, to: -1, values: ['2', '0', '1'], flow: '7 → 2 교체',
            hud: [
                ['현재', '프레임 0', ''],
                ['프레임', '2 · 0 · 1', 'warn'],
                ['페이지 폴트', '4', '']
            ]
        },
        {
            key: 'step-3', name: '참조 0', kind: '원리', goal: 1,
            title: '참조 0',
            body: '이미 적재된 페이지이므로 히트입니다. FIFO 포인터는 움직이지 않고 LRU는 사용 시각을 갱신합니다.',
            from: 1, to: -1, values: ['2', '0 · HIT', '1'], flow: 'page 0 · HIT',
            hud: [
                ['현재', '프레임 1', ''],
                ['프레임', '2 · 0 · 1 (HIT)', 'good'],
                ['페이지 폴트', '4', '']
            ]
        },
        {
            key: 'step-4', name: '참조 3', kind: '원리', goal: 1,
            title: '참조 3',
            body: 'FIFO는 0을 교체하지만 LRU는 가장 오래 안 쓴 1을 교체합니다. 아래는 FIFO 상태입니다.',
            from: 1, to: -1, values: ['2', '3', '1'], flow: 'FIFO: 0 → 3',
            hud: [
                ['현재', '프레임 1', ''],
                ['프레임', '2 · 3 · 1', 'warn'],
                ['페이지 폴트', '5', '']
            ]
        },
        {
            key: 'step-5', name: '정책 비교', kind: '원리', goal: 2,
            title: '정책 비교',
            body: '같은 전체 참조열에서 FIFO 10회, LRU 9회, Optimal 7회 폴트입니다. Optimal은 미래 참조를 사용합니다.',
            from: 2, to: -1, names: ['FIFO', 'LRU', 'Optimal'],
            values: ['10 faults', '9 faults', '7 faults'],
            flow: '정책별 전체 참조열 비교',
            hud: [
                ['현재', '정책 비교', ''],
                ['프레임', '정책별 전체 참조열', ''],
                ['페이지 폴트', 'FIFO 10 · LRU 9 · OPT 7', '']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '원리', goal: 2,
            title: '정리',
            body: 'FIFO는 적재 순서, LRU는 최근 사용 시각, Optimal은 미래 사용 거리를 기준으로 고릅니다.',
            from: 0, to: -1, names: ['FIFO', 'LRU', 'Optimal'], values: ['적재 순서', '최근 사용', '미래 사용'],
            flow: '',
            hud: [
                ['현재', '교체 기준', ''],
                ['교체 기준', '적재 순서 · 최근 사용 · 미래', ''],
                ['페이지 폴트', 'OPT가 하한', '']
            ]
        }
    ];

    var ORIGINAL = JSON.stringify(STEPS);
    var DEFAULT_REF = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2];
    var REF = DEFAULT_REF.slice();
    var view;

    /**
     * 교체할 프레임을 고른다.
     *
     * @param policy 'fifo' · 'lru' · 'opt'
     * @param frames 지금 프레임에 담긴 페이지
     * @param loaded 프레임마다 적재된 시점
     * @param used 프레임마다 마지막으로 쓰인 시점
     * @param now 지금 참조 번호
     * @returns 교체할 프레임 번호
     */
    function pick(policy, frames, loaded, used, now) {
        var best = 0, score = [];
        frames.forEach(function (page, slot) {
            if (policy === 'fifo') score[slot] = -loaded[slot];
            else if (policy === 'lru') score[slot] = -used[slot];
            else {
                var at = REF.indexOf(page, now + 1);
                score[slot] = at < 0 ? Infinity : at;
            }
            if (score[slot] > score[best]) best = slot;
        });
        return best;
    }

    /**
     * 참조열을 정책대로 돌려 참조마다 상태를 기록한다.
     *
     * @param policy 'fifo' · 'lru' · 'opt'
     * @returns 참조마다 { page, frames, slot, fault, victim, faults } 배열
     */
    function simulate(policy) {
        var frames = [null, null, null], loaded = [], used = [], faults = 0, log = [];
        REF.forEach(function (page, i) {
            var slot = frames.indexOf(page), fault = slot < 0, victim = null;
            if (fault) {
                faults++;
                slot = frames.indexOf(null);
                if (slot < 0) {
                    slot = pick(policy, frames, loaded, used, i);
                    victim = frames[slot];
                }
                frames[slot] = page;
                loaded[slot] = i;
            }
            used[slot] = i;
            log.push({
                page: page, frames: frames.slice(), slot: slot, fault: fault, victim: victim,
                faults: faults
            });
        });
        return log;
    }

    /**
     * 참조 하나의 FIFO 상태를 단계 데이터로 옮긴다.
     *
     * @param step 고칠 단계
     * @param s simulate 가 기록한 참조 하나
     * @param body 해설
     */
    function put(step, s, body) {
        var hit = !s.fault;
        step.title = '참조 ' + s.page;
        step.name = '참조 ' + s.page;
        step.body = body;
        step.from = s.slot;
        step.to = -1;
        step.values = s.frames.map(function (page, slot) {
            if (page === null) return '비어 있음';
            return slot === s.slot && hit ? page + ' · HIT' : String(page);
        });
        step.flow = hit ? 'page ' + s.page + ' · HIT'
            : s.victim !== null ? s.victim + ' → ' + s.page + ' 교체' : 'page ' + s.page + ' · FAULT';
        step.hud = [
            ['현재', '프레임 ' + s.slot, ''],
            ['프레임', s.frames.map(function (page) {
                return page === null ? '—' : page;
            }).join(' · ') + (hit ? ' (HIT)' : ''), hit ? 'good' : s.victim !== null ? 'warn' : ''],
            ['페이지 폴트', String(s.faults), '']
        ];
    }

    /**
     * 넣은 참조열로 세 정책을 돌려 해설을 바꾼다.
     */
    function rewrite() {
        var fifo = simulate('fifo'), lru = simulate('lru'), opt = simulate('opt');
        var last = REF.length - 1;

        /**
         * 조건에 처음 맞는 참조 번호를 찾는다.
         *
         * @param test 참조 번호를 받아 맞으면 true 를 돌려주는 함수
         * @returns 참조 번호, 없으면 -1
         */
        function first(test) {
            for (var i = 0; i <= last; i++) if (test(i)) return i;
            return -1;
        }

        var full = first(function (i) {
            return fifo[i].frames.indexOf(null) < 0;
        });
        var swap = first(function (i) {
            return fifo[i].victim !== null;
        });
        var hit = first(function (i) {
            return !fifo[i].fault;
        });
        var split = first(function (i) {
            return fifo[i].fault !== lru[i].fault || fifo[i].victim !== lru[i].victim;
        });
        var counts = [fifo, lru, opt].map(function (log) {
            return log[last].faults;
        });

        put(STEPS[0], fifo[0], '참조열: <code>' + REF.join(', ')
            + '</code>, 프레임 3개를 사용합니다. 프레임이 모두 비어 있어 첫 참조는 폴트입니다.');
        STEPS[0].title = '참조 ' + REF[0];
        if (full >= 0) {
            put(STEPS[1], fifo[full], '빈 프레임이 모두 차서 누적 폴트가 ' + fifo[full].faults + '번이 됩니다.');
        } else {
            put(STEPS[1], fifo[last], '서로 다른 페이지가 3개보다 적어 프레임이 끝까지 차지 않습니다. 교체는 일어나지 않습니다.');
        }
        if (swap >= 0) {
            var l = lru[swap];
            put(STEPS[2], fifo[swap], '프레임이 가득 찬 뒤 처음 나온 폴트입니다. FIFO가 내보내는 페이지: <code>'
                + fifo[swap].victim + '</code> (가장 먼저 들어옴). LRU가 내보내는 페이지: <code>'
                + (l.victim === null ? '-' : l.victim) + '</code> (가장 오래 안 씀).');
        } else {
            put(STEPS[2], fifo[last], '이 참조열에서는 페이지 교체가 한 번도 일어나지 않습니다.');
        }
        if (hit >= 0) {
            put(STEPS[3], fifo[hit], '이미 적재된 페이지이므로 히트입니다. FIFO 포인터는 움직이지 않고 LRU는 사용 시각을 갱신합니다.');
        } else {
            put(STEPS[3], fifo[last], '이 참조열에는 히트가 없습니다. 참조마다 폴트입니다.');
        }
        if (split >= 0) {
            var f = fifo[split], g = lru[split];
            var text = f.fault && g.fault
                ? 'FIFO가 내보내는 페이지: <code>' + f.victim + '</code>, LRU가 내보내는 페이지: <code>' + g.victim + '</code>.'
                : f.fault ? 'FIFO는 폴트, LRU는 히트입니다.' : 'FIFO는 히트, LRU는 폴트입니다.';
            put(STEPS[4], f, '두 정책이 처음으로 다르게 움직이는 지점입니다. ' + text + ' 아래는 FIFO 상태입니다.');
        } else {
            put(STEPS[4], fifo[last], '이 참조열에서는 FIFO와 LRU가 끝까지 같은 선택을 합니다. 아래는 FIFO의 마지막 상태입니다.');
        }
        STEPS[5].body = '같은 전체 참조열에서 FIFO ' + counts[0] + '회, LRU ' + counts[1] + '회, Optimal '
            + counts[2] + '회 폴트입니다. Optimal은 미래 참조를 사용합니다.';
        STEPS[5].values = counts.map(function (n) {
            return n + ' faults';
        });
        STEPS[5].hud[2] = ['페이지 폴트', 'FIFO ' + counts[0] + ' · LRU ' + counts[1] + ' · OPT ' + counts[2], ''];
    }

    /**
     * 시각화 위에 참조열 입력 칸을 붙인다. 계산 단추는 화면을 다시 열지 않고 그 자리에서 다시 그린다.
     */
    function addForm() {
        var form = document.createElement('form');
        form.className = 'viz-input';
        var set = document.createElement('fieldset');
        var legend = document.createElement('legend');
        legend.textContent = '참조열';
        set.appendChild(legend);
        REF.forEach(function (value, i) {
            var input = document.createElement('input');
            input.type = 'number';
            input.name = 'ref';
            input.value = value;
            input.min = 0;
            input.max = 9;
            input.required = true;
            input.setAttribute('aria-label', '참조 ' + (i + 1));
            set.appendChild(input);
        });
        form.appendChild(set);
        var button = document.createElement('button');
        button.textContent = '이 값으로 계산';
        form.appendChild(button);
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            REF = new FormData(form).getAll('ref').map(Number);
            JSON.parse(ORIGINAL).forEach(function (step, i) {
                STEPS[i] = step;
            });
            if (REF.join() !== DEFAULT_REF.join()) rewrite();
            view.refresh();
        });
        form.addEventListener('keydown', function (e) {
            e.stopPropagation();
        });
        mount.parentNode.insertBefore(form, mount);
    }

    addForm();

    view = window.CsFlow.viz25.stage({
        mount: mount,
        title: '페이지 교체',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '현재 처리' },
            { tone: 'calm', text: '참여자 · 저장 상태' }
        ],

        /**
         * 프레임 0~2 세 블록을 놓고 이번 참조가 폴트인지 히트인지, 어느 프레임이 교체되는지 그린다. 선 위에 참조 동작이 뜨고, 블록 밑에 그 프레임에 담긴
         * 페이지를 적는다. names 가 있는 단계는 블록이 프레임이 아니라 정책이다 (폴트 수 · 교체 기준 비교).
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, n, a, b;

            /**
             * 노드 박스의 반폭. 이름이 길면 넓어진다.
             *
             * @param node NODES 의 한 항목
             * @returns 박스 반폭
             */
            function halfW(node) {
                return Math.max(48, k.textW(node.name, 12) / 2 + 12);
            }

            /**
             * 두 노드 박스 옆면 사이를 잇는 선을 긋는다. 박스 위의 이름을 가로지르지 않는다.
             *
             * @param from 출발 노드
             * @param to 도착 노드
             * @param o link 옵션 (좌표 제외)
             */
            function wire(from, to, o) {
                var dir = to.x > from.x ? 1 : -1;
                o.x1 = from.x + dir * halfW(from);
                o.y1 = from.y;
                o.x2 = to.x - dir * halfW(to);
                o.y2 = to.y;
                k.link(svg, o);
            }

            for (i = 0; !step.names && i < LINKS.length; i++) {
                wire(NODES[LINKS[i][0]], NODES[LINKS[i][1]], {
                    tone: 'calm', op: 0.22, arrow: 'none'
                });
            }
            if (step.to >= 0) {
                wire(NODES[step.from], NODES[step.to], {
                    tone: 'accent', t: k.ez(t), ring: 'accent', ringR: 7
                });
            }
            if (step.flow) {
                a = NODES[step.from];
                b = step.to >= 0 ? NODES[step.to] : a;
                var flowX = step.names ? 0 : b.x;
                var flowY = b.y - 78;
                k.text(svg, {
                    x: flowX, y: flowY, text: step.flow, size: 11, wrap: 170, plate: true,
                    tone: 'accent'
                });
            }
            for (i = 0; i < NODES.length; i++) {
                n = NODES[i];
                var active = !step.names && i === (step.to >= 0 ? step.to : step.from);
                var changed = !prev || prev.values[i] !== step.values[i];
                var tone = active ? 'accent' : 'calm';
                var rise = active ? 7 * k.ez(t) : 0;
                var hw = halfW(n);
                k.box(svg, {
                    cx: n.x, cy: n.y, hw: hw, hh: 22, body: 30, tone: tone,
                    state: active ? 'now' : changed ? 'done' : 'idle', rise: rise
                });
                k.text(svg, {
                    x: n.x, y: n.y - rise, text: step.names ? step.names[i] : n.name, size: 12,
                    bold: true
                });
                k.text(svg, {
                    x: n.x, y: n.y + 98, text: step.values[i], size: 11, wrap: 150, plate: true,
                    tone: tone
                });
            }
        }
    });
})();