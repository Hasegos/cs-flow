/**
 * VM vs 컨테이너 — 2.5D 시각화
 *
 * 같은 하드웨어 위에 앱 셋을 올리는 두 방식을 나란히 쌓는다. 층을 하나씩 올려 구조를 비교하고,
 * 자원과 시작 시간을 별도 수치로 비교하고 커널이 뚫렸을 때 번지는 범위를 본다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var GOALS = [
        'VM 과 컨테이너가 쌓는 층이 어떻게 다른지',
        '게스트 OS 가 있고 없음이 자원과 시작 시간을 얼마나 바꾸는지',
        '커널이 뚫렸을 때 영향이 번지는 범위가 왜 다른지'
    ];

    var STEPS = [
        {
            key: 'hw', name: '같은 하드웨어', kind: '원리', goal: 0,
            title: '같은 하드웨어 위에 두 방식',
            body: '앱 3개를 격리해 실행하는 두 가지 방법을 비교합니다. 왼쪽은 가상 머신(VM), 오른쪽은 컨테이너이고 '
                + '맨 아래는 같은 하드웨어(CPU, 메모리, 디스크)입니다.',
            layer: 1,
            hud: [
                ['앱', '3 개', ''],
                ['방식', 'VM · 컨테이너', ''],
                ['하드웨어', '같음', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: 'VM 은 컴퓨터 한 대를 통째로 흉내 내고, 컨테이너는 같은 커널 위에서 프로세스를 격리합니다.'
            }
        },
        {
            key: 'layer', name: '중간 층', kind: '원리', goal: 0,
            title: '하이퍼바이저와 호스트 커널',
            body: 'VM 은 하드웨어를 가상화하는 <code>하이퍼바이저</code> 를 두고, 컨테이너는 호스트 운영체제(커널)와 '
                + '컨테이너 런타임을 둡니다.',
            layer: 2,
            hud: [
                ['VM 의 중간 층', '하이퍼바이저', ''],
                ['컨테이너의 중간 층', '호스트 OS', ''],
                ['앱', '3 개', '']
            ],
            deltas: [
                ['+', 'VM: 하이퍼바이저'],
                ['+', '컨테이너: 호스트 OS + 런타임']
            ]
        },
        {
            key: 'apps', name: '앱 올리기', kind: '원리', goal: 0,
            title: '그 위에 앱 3개',
            body: '그 위에서 앱 3개를 실행합니다. 앱은 필요한 라이브러리와 함께 묶여 있습니다.',
            layer: 3,
            hud: [
                ['앱', '3 개', 'good'],
                ['VM 의 앱', '3 개', ''],
                ['컨테이너의 앱', '3 개', '']
            ],
            deltas: [
                ['+', '앱 3개를 양쪽에 올림']
            ]
        },
        {
            key: 'kernel', name: '게스트 OS', kind: '트레이드오프', goal: 0,
            title: '추가 커널은 VM 에만',
            body: 'VM 은 앱마다 <code>게스트 운영체제</code> 를 따로 띄우므로 커널이 3개 더 있습니다. 컨테이너는 '
                + '호스트 커널 하나를 공유해 추가 커널이 <code>0</code> 개입니다.',
            layer: 4,
            hud: [
                ['추가 커널(VM)', '3 개', 'bad'],
                ['추가 커널(컨테이너)', '0 개', 'good'],
                ['커널', '컨테이너는 공유', '']
            ],
            deltas: [
                ['+', 'VM: 게스트 OS 3개'],
                ['+', '컨테이너: 호스트 커널 공유']
            ]
        },
        {
            key: 'cost', name: '자원', kind: '트레이드오프', goal: 1,
            title: '게스트 OS 가 메모리를 먹습니다',
            body: 'VM 은 앱마다 게스트 OS(<code>1024MB</code> 가정)와 앱(<code>100MB</code> 가정)이 필요해 3 × '
                + '1,124 = <code>3,372MB</code> 입니다. 컨테이너는 앱만 있으면 되어 3 × 100 = <code>300MB</code> '
                + '입니다. 값은 방식의 차이를 보이기 위한 가정입니다.',
            layer: 4, metric: 1,
            hud: [
                ['VM', '3,372 MB', 'bad'],
                ['컨테이너', '300 MB', 'good'],
                ['차이', '약 11 배', '']
            ],
            deltas: [
                ['~', 'VM 3,372MB ↔ 컨테이너 300MB']
            ]
        },
        {
            key: 'boot', name: '시작', kind: '트레이드오프', goal: 1,
            title: '컨테이너는 바로 시작합니다',
            body: 'VM 은 게스트 운영체제를 부팅해야 하고(<code>30</code> 단위 가정), 컨테이너는 격리된 프로세스를 '
                + '시작하면 됩니다(<code>1</code> 단위 가정).',
            layer: 4, metric: 2,
            hud: [
                ['VM 시작', '30', 'bad'],
                ['컨테이너 시작', '1', 'good'],
                ['이유', '부팅 여부', '']
            ],
            deltas: [
                ['~', 'VM 30 ↔ 컨테이너 1']
            ]
        },
        {
            key: 'isolate', name: '격리의 경계', kind: '함정', goal: 2,
            title: '커널이 뚫리면',
            body: '호스트 커널의 취약점이 악용되면 그 커널을 쓰는 컨테이너 <code>3/3</code> 개가 영향을 받을 수 있고 '
                + '호스트도 위험해집니다. VM 은 한 게스트의 커널이 뚫려도 그 VM <code>1/3</code> 에 한정되고, '
                + '번지려면 하이퍼바이저 경계를 또 넘어야 합니다.',
            layer: 4, metric: 2, hit: true,
            hud: [
                ['컨테이너 영향', '3 / 3', 'bad'],
                ['VM 영향', '1 / 3', 'warn'],
                ['경계', '하이퍼바이저', '']
            ],
            deltas: [
                ['-', '컨테이너: 커널 하나를 모두 공유'],
                ['+', 'VM: 게스트 사이에 경계']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '컨테이너의 격리는 커널 기능(namespace, cgroups)에 기댑니다. 그래서 경계가 상대적으로 얇습니다.'
            }
        },
        {
            key: 'summary', name: '정리', kind: '원리', goal: 2,
            title: '가볍고 빠른 대신 경계가 얇다',
            body: '컨테이너는 게스트 OS 비용이 없어 자원을 적게 쓰고 빨리 시작합니다. 대신 호스트와 같은 종류의 커널을 '
                + '써야 하고 격리 경계가 얇습니다. 보안이 중요하면 컨테이너를 VM 안에서 돌리는 구성도 씁니다.',
            layer: 4, metric: 2,
            hud: [
                ['자원', '컨테이너 유리', 'good'],
                ['시작', '컨테이너 유리', 'good'],
                ['격리', 'VM 유리', 'warn']
            ],
            deltas: [
                ['+', '게스트 OS 없음: 적은 자원, 빠른 시작'],
                ['-', '커널 공유: 얇은 격리 경계']
            ],
            wide: true
        }
    ];

    var NOW = {
        hw: [0],
        layer: [1],
        apps: [3],
        kernel: [2],
        cost: [2, 3],
        boot: [2],
        isolate: [1, 2, 3]
    };

    var ROW_Y = [130, 62, -8, -78];
    var COL_X = [-160, 160];

    /**
     * 층 j 가 이 단계에서 보이는지.
     *
     * @param step 지금 단계
     * @param j 층 번호
     * @returns 보이면 true
     */
    function shown(step, j) {
        if (j === 0) return true;
        if (j === 1) return step.layer >= 2;
        if (j === 3) return step.layer >= 3;
        return step.layer >= 4;
    }

    /**
     * 한쪽 열(VM 또는 컨테이너)을 아래층부터 쌓는다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param col 0 은 가상 머신, 1 은 컨테이너
     * @param k 그리기 도구
     */
    function column(svg, step, col, k) {
        var x = COL_X[col];
        var lit = NOW[step.key] || [];
        var j, a, ax, tone, state, name;
        k.text(svg, { x: x, y: -128, text: col === 0 ? '가상 머신' : '컨테이너', size: 10, bold: true });
        for (j = 0; j < 4; j++) {
            if (!shown(step, j)) continue;
            state = lit.indexOf(j) >= 0 ? 'now' : 'done';
            if (j <= 1) {
                tone = j === 0 ? 'calm' : (step.hit && col === 1 ? 'bad' : 'accent');
                name = j === 0 ? '하드웨어' : (col === 0 ? '하이퍼바이저' : '호스트 OS + 런타임');
                k.box(svg, {
                    cx: x, cy: ROW_Y[j], hw: 140, hh: 17, body: 12, tone: tone, state: state
                });
                k.text(svg, { x: x, y: ROW_Y[j], text: name, size: 9.5, bold: true });
                continue;
            }
            if (j === 2 && col === 1) {
                k.text(svg, { x: x, y: ROW_Y[j], text: '커널 공유', size: 9, tone: 'ok', bold: true });
                continue;
            }
            for (a = 0; a < 3; a++) {
                ax = x + (a - 1) * 94;
                tone = step.hit && (col === 1 || a === 0) ? 'bad' : (j === 2 ? 'warn' : 'ok');
                k.box(svg, {
                    cx: ax, cy: ROW_Y[j], hw: 43, hh: 17, body: 12, tone: tone, state: state
                });
                k.text(svg, {
                    x: ax, y: ROW_Y[j], text: (j === 2 ? 'OS ' : '앱 ') + (a + 1), size: 8.5,
                    bold: true
                });
            }
        }
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'VM vs 컨테이너',
        pad: 16,
        aspect: 1.62,
        readable: true,
        view: '-320 -150 640 436',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '하이퍼바이저 · 호스트 커널' },
            { tone: 'warn', text: '앱마다 따로 있는 게스트 OS' },
            { tone: 'ok', text: '앱 · 가벼운 쪽' },
            { tone: 'bad', text: '비용이 큰 쪽 · 뚫린 곳' }
        ],

        /**
         * 가상 머신과 컨테이너의 층을 나란히 쌓고 자원과 시작 시간을 아래 줄에 적는다.
         * 층이 올라올 때마다 새 층이 밝아지고, 마지막 비교에서는 커널이 뚫린 블록이 빨개진다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            column(svg, step, 0, k);
            column(svg, step, 1, k);
            if (step.metric >= 1) {
                k.text(svg, {
                    x: COL_X[0], y: 205, text: '메모리 3,372 MB', size: 9.5, tone: 'bad', bold: true
                });
                k.text(svg, {
                    x: COL_X[1], y: 205, text: '메모리 300 MB', size: 9.5, tone: 'ok', bold: true
                });
            }
            if (step.metric >= 2) {
                k.text(svg, { x: 0, y: 248, text: '시작  VM 30 : 컨테이너 1', size: 9, bold: true });
            }
        }
    });
})();