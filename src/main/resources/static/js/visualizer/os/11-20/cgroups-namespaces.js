/**
 * cgroups / namespace — 2.5D 시각화
 *
 * 위쪽은 호스트와 컨테이너 둘이 같은 프로세스를 다른 PID 로 보는 모습(namespace),
 * 아래쪽은 컨테이너 A 의 메모리와 CPU 상한(cgroups)이다. 마지막 단계에서 둘이 한 컨테이너가 된다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var PROCS = [
        { h: 1, v: 1, n: 'systemd', ns: 0 },
        { h: 412, v: 412, n: 'sshd', ns: 0 },
        { h: 3001, v: 1, n: 'app', ns: 1 },
        { h: 3002, v: 2, n: 'worker', ns: 1 },
        { h: 3101, v: 1, n: 'db', ns: 2 },
        { h: 3102, v: 2, n: 'cache', ns: 2 }
    ];

    var COL = [
        { x: -240, name: '호스트', tone: 'calm' },
        { x: 0, name: '컨테이너 A', tone: 'accent' },
        { x: 240, name: '컨테이너 B', tone: 'ok' }
    ];

    var GOALS = [
        'namespace 가 프로세스에게 보이는 범위를 나누는 방법',
        'cgroups 가 메모리와 CPU 사용량을 제한하는 방법',
        '둘이 합쳐져 컨테이너가 되는 것'
    ];

    var STEPS = [
        {
            key: 'host', name: '호스트 시야', kind: '원리', goal: 0,
            title: '호스트에서는 전부 일반 프로세스',
            body: '호스트에서 본 프로세스 목록입니다. 컨테이너 A 와 B 에 들어갈 프로세스도 지금은 호스트 PID('
                + '<code>3001</code>, <code>3002</code>, <code>3101</code>, <code>3102</code>)를 '
                + '가진 평범한 프로세스입니다.',
            ns: 0,
            hud: [
                ['호스트 프로세스', '6 개', ''],
                ['컨테이너', '0 개', ''],
                ['PID 시야', '호스트 전체', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: 'namespace 는 "무엇이 보이는가", cgroups 는 "얼마나 쓸 수 있는가" 를 다룹니다.'
            }
        },
        {
            key: 'nsA', name: 'A 의 PID 공간', kind: '원리', goal: 0,
            title: '컨테이너 A 에 PID namespace',
            body: 'A 에 PID namespace 를 만들면 A 안에서는 자기 프로세스 2개만 보이고 첫 프로세스(<code>app</code>)의 '
                + 'PID 가 <code>1</code> 이 됩니다. 호스트에서는 같은 프로세스가 PID <code>3001</code> 입니다.',
            ns: 1,
            hud: [
                ['A 안 프로세스', '2 개', 'good'],
                ['app 의 PID', '1 (호스트 3001)', 'good'],
                ['컨테이너', '1 개', '']
            ],
            deltas: [
                ['~', 'app: PID 3001 → 1 (A 안에서)'],
                ['+', 'A 안에서는 자기 프로세스만 보임']
            ]
        },
        {
            key: 'nsB', name: 'B 의 PID 공간', kind: '원리', goal: 0,
            title: 'B 도 자기 namespace',
            body: '컨테이너 B 도 자기 PID namespace 를 가져 첫 프로세스(<code>db</code>)가 '
                + 'PID <code>1</code> 입니다. '
                + 'A 와 B 에 PID 1 이 각각 있어도 서로 다른 namespace 라 충돌하지 않습니다.',
            ns: 2,
            hud: [
                ['A 의 PID 1', 'app', ''],
                ['B 의 PID 1', 'db', 'good'],
                ['컨테이너', '2 개', '']
            ],
            deltas: [
                ['~', 'db: PID 3101 → 1 (B 안에서)'],
                ['+', 'PID 1 이 둘이어도 충돌 없음']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: 'PID 뿐 아니라 마운트 · 네트워크 · 호스트 이름도 namespace 별로 따로 나눌 수 있습니다.'
            }
        },
        {
            key: 'memUse', name: '메모리 사용', kind: '원리', goal: 1,
            title: '그룹의 메모리 사용량',
            body: '프로세스 그룹에 cgroup 을 만들어 메모리 상한 <code>512MB</code> 를 겁니다(값은 예시). '
                + '그룹이 <code>256MB</code> 를 쓰고 있어 상한의 50% 입니다.',
            ns: 2, mem: 256,
            hud: [
                ['메모리 사용', '256 MB', ''],
                ['상한', '512 MB', ''],
                ['사용 비율', '50%', 'good']
            ],
            deltas: [
                ['+', 'cgroup: 메모리 상한 512MB'],
                ['~', '사용량 0 → 256MB']
            ]
        },
        {
            key: 'memLimit', name: '상한에 닿음', kind: '원리', goal: 1,
            title: '사용량이 상한에 닿았습니다',
            body: '사용량이 <code>512MB</code> 로 상한에 닿았습니다. 상한에 가까워지면 커널이 그 그룹의 메모리를 '
                + '회수하려고 합니다.',
            ns: 2, mem: 512,
            hud: [
                ['메모리 사용', '512 MB', 'warn'],
                ['상한', '512 MB', ''],
                ['사용 비율', '100%', 'warn']
            ],
            deltas: [
                ['~', '사용량 256 → 512MB'],
                ['-', '여유 메모리 0']
            ]
        },
        {
            key: 'oom', name: 'OOM', kind: '함정', goal: 1,
            title: '상한을 넘으면 OOM killer',
            body: '그룹이 <code>128MB</code> 를 더 요청합니다. 회수로도 해결되지 않으면 상한을 넘은 그룹 안에서 '
                + 'OOM killer 가 프로세스를 종료합니다. 종료 대상은 그 그룹 안에서 고르므로 다른 그룹의 프로세스는 '
                + '보통 영향받지 않습니다.',
            ns: 2, mem: 640, oom: true,
            hud: [
                ['메모리 요청', '640 MB', 'bad'],
                ['상한', '512 MB', ''],
                ['결과', 'OOM 종료', 'bad']
            ],
            deltas: [
                ['-', '그룹 안의 프로세스 종료'],
                ['+', '다른 그룹은 보통 무사']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '컨테이너가 갑자기 종료되었다면 메모리 상한을 넘어 OOM 으로 죽었는지 먼저 의심합니다.'
            }
        },
        {
            key: 'cpu', name: 'CPU 상한', kind: '원리', goal: 1,
            title: 'CPU 는 주기마다 쿼터',
            body: 'CPU 상한이 <code>100000µs</code> 주기마다 <code>50000µs</code>(50%)라면, CPU 를 100% 쓰려는 '
                + '프로세스도 50% 까지만 실행되고 나머지는 다음 주기까지 멈춥니다(throttling).',
            ns: 2, mem: 512, cpu: true,
            hud: [
                ['CPU 요구', '100%', ''],
                ['CPU 실행', '50%', 'good'],
                ['멈춤', '50%', 'bad']
            ],
            deltas: [
                ['~', '실행: 100% 요구 → 50% 실행'],
                ['-', '나머지 50% 는 다음 주기까지 대기']
            ]
        },
        {
            key: 'compose', name: '컨테이너의 조합', kind: '원리', goal: 2,
            title: '컨테이너 = namespace + cgroups',
            body: '컨테이너는 별도의 커널 기능이 아니라 호스트 커널의 namespace(보이는 범위)와 cgroups(쓰는 양)를 '
                + '조합해 프로세스를 격리한 것입니다. Mount · Network namespace 도 같은 방식으로 더해집니다.',
            ns: 2, mem: 512, cpu: true,
            hud: [
                ['namespace', '보이는 범위', ''],
                ['cgroups', '쓰는 양', ''],
                ['컨테이너', '둘의 조합', 'good']
            ],
            deltas: [
                ['+', 'namespace: 자기만의 시야'],
                ['+', 'cgroups: 자원 사용 상한']
            ],
            wide: true
        }
    ];

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'cgroups / namespace',
        pad: 16,
        aspect: 1.62,
        readable: true,
        view: '-320 -315 640 640',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '컨테이너 A · 상한 안의 사용량' },
            { tone: 'ok', text: '컨테이너 B · 실행되는 CPU' },
            { tone: 'warn', text: '상한에 닿은 메모리' },
            { tone: 'bad', text: '상한을 넘어 종료 · 멈춤' }
        ],

        /**
         * PID 시야, 메모리 상한, CPU 주기를 나눠 그리고 마지막에는 격리와 제한의 역할을 비교한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, j, x, y, inside, p;
            if (step.key === 'compose') {
                k.text(svg, {
                    x: 0, y: -275, text: '격리된 시야 + 자원 제한', size: 10, bold: true, wrap: 560
                });
                k.box(svg, {
                    cx: 0, cy: -155, hw: 215, hh: 43, body: 46, tone: 'accent', state: 'done'
                });
                k.text(svg, { x: 0, y: -155, text: 'namespace', size: 11, bold: true });
                k.text(svg, {
                    x: 0, y: 10, text: 'PID 1 · 2 (호스트 3001 · 3002)',
                    size: 8.5, wrap: 550, plate: true
                });
                k.box(svg, {
                    cx: 0, cy: 140, hw: 215, hh: 43, body: 46, tone: 'accent', state: 'done'
                });
                k.text(svg, { x: 0, y: 140, text: 'cgroups', size: 11, bold: true });
                k.text(svg, { x: 0, y: 266, text: '메모리 512MB · CPU 50%', size: 10, bold: true });
                k.text(svg, { x: 0, y: 312, text: '시야와 자원은 별도로 제어', size: 9, wrap: 550 });
                return;
            }
            if (step.mem === undefined) {
                for (i = 0; i < COL.length; i++) {
                    x = (i - 1) * 200;
                    inside = i > 0 && step.ns >= i;
                    k.text(svg, {
                        x: x, y: -240,
                        text: i === 0 ? '호스트'
                            : (inside ? '컨테이너 ' + (i === 1 ? 'A' : 'B') : '호스트 PID'),
                        size: 9, bold: true, wrap: 185
                    });
                    for (j = 0; j < 2; j++) {
                        p = PROCS[i * 2 + j];
                        y = -125 + j * 225;
                        k.box(svg, {
                            cx: x, cy: y, hw: 87, hh: 34, body: 38,
                            tone: inside ? COL[i].tone : 'calm', state: 'done'
                        });
                        k.text(svg, { x: x, y: y, text: p.n, size: 9, bold: true });
                        k.text(svg, {
                            x: x, y: y + 101, text: 'PID ' + (inside ? p.v : p.h),
                            size: 9, bold: true
                        });
                        if (inside) {
                            k.text(svg, { x: x, y: y + 151, text: '호스트 ' + p.h, size: 8.5 });
                        }
                    }
                }
                return;
            }
            k.text(svg, {
                x: 0, y: -244, text: '컨테이너 A · 메모리 상한 512MB', size: 10, bold: true, wrap: 550
            });
            for (i = 0; i < 4; i++) {
                x = (i - 1.5) * 140;
                var used = i < Math.min(step.mem, 512) / 128;
                var fill = step.mem > 512 ? 'bad' : (step.mem === 512 ? 'warn' : 'accent');
                k.box(svg, {
                    cx: x, cy: -125, hw: 62, hh: 32, body: 36,
                    tone: used ? fill : 'calm', state: used ? 'done' : 'idle'
                });
                k.text(svg, { x: x, y: -125, text: '128', size: 9, bold: true });
            }
            k.text(svg, {
                x: 0, y: -14,
                text: step.mem > 512 ? step.mem + 'MB 요청 → OOM' : '사용 ' + step.mem + ' / 512 MB',
                size: 10, bold: true, tone: step.mem > 512 ? 'bad' : 'accent'
            });
            if (step.cpu) {
                k.text(svg, { x: 0, y: 65, text: 'CPU 상한 50% · 주기 100ms', size: 10, bold: true });
                k.cell(svg, { x: -260, y: 120, w: 260, h: 48, r: 6, tone: 'ok', state: 'done' });
                k.cell(svg, { x: 0, y: 120, w: 260, h: 48, r: 6, tone: 'bad', state: 'done' });
                k.text(svg, { x: -130, y: 144, text: '실행 50ms', size: 9, bold: true });
                k.text(svg, { x: 130, y: 144, text: '대기 50ms', size: 9, bold: true });
                k.text(svg, {
                    x: 0, y: 240, text: '상한에 닿으면 다음 주기까지 기다립니다', size: 9, wrap: 550
                });
            } else {
                k.text(svg, {
                    x: 0, y: 120,
                    text: step.mem > 512 ? '상한을 넘는 할당: OOM 처리' : '128MB씩 할당하며 상한과 비교',
                    size: 9.5, wrap: 550
                });
            }
        }
    });
})();