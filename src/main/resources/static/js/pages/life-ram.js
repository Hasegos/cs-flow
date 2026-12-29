/**
 * 램 화면. 앱을 켜고 끄며 램 10칸이 앱 · 캐시 · 빈 칸으로 바뀌고, 넘치면 SSD 로 밀려나는 것을 보여준다.
 */
(function () {
    'use strict';

    var APPS = {
        web: { name: '브라우저', size: 3 },
        game: { name: '게임', size: 4 },
        edit: { name: '영상 편집', size: 4 }
    };
    var SAY = {
        start: '램이 10칸인 컴퓨터예요. 버튼을 누르고 아래 "램 속"이 어떻게 차는지 보세요.',
        open: '앱이 램에 올라왔어요. 램에 있는 건 바로바로 움직여요.',
        warm: '아까 읽은 파일이 램에 남아 있어서 더 빨리 켜졌어요.',
        evict: '캐시를 버리고 바로 자리를 냈어요. 원본은 SSD에 있으니 잃는 게 없어요.',
        switch: '램에 그대로 있으니 바로 보여요.',
        copy: '빈 램이 놀지 않게 읽은 파일을 남겨 뒀어요. 90%인데 멀쩡해요.',
        close: '앱이 쓰던 칸은 비었고, 읽었던 파일만 캐시로 남았어요.',
        drop: 'SSD로 밀려나 있던 앱을 껐어요. 램은 그대로예요.',
        swap: '자리가 모자라서 오래 안 쓴 앱을 SSD로 옮겼어요. 느려지기 시작해요.',
        back: 'SSD에서 다시 읽어 오느라 느렸어요. 램이 모자란 신호예요.'
    };

    var say = document.getElementById('lifeSay');
    var grid = document.getElementById('ramGrid');
    if (!say || !grid) return;

    var cells = grid.querySelectorAll('.ram-grid__cell');
    var appName = document.getElementById('ramApp');
    var msg = document.getElementById('ramMsg');
    var fill = document.getElementById('ramFill');
    var percent = document.getElementById('ramPercent');
    var ready = document.getElementById('ramReady');
    var none = document.getElementById('ramNone');
    var chips = document.querySelectorAll('[data-swap]');
    var buttons = document.querySelectorAll('[data-act]');

    var state;
    var timer;

    /**
     * 처음 상태로 되돌린다. 칸 값은 null(빈 칸), 'os', 앱 키, 'cache' 중 하나다.
     */
    function reset() {
        clearTimeout(timer);
        state = {
            ram: ['os', 'os', null, null, null, null, null, null, null, null],
            cached: {},
            apps: { web: 'off', game: 'off', edit: 'off' },
            seen: { web: 0, game: 0, edit: 0 },
            clock: 0,
            front: null,
            last: 'start',
            message: null
        };
        draw();
    }

    /**
     * 어떤 값을 가진 칸의 수를 센다.
     *
     * @param {?string} value 칸 값
     * @returns {number} 칸 수
     */
    function count(value) {
        return state.ram.filter(function (cell) {
            return cell === value;
        }).length;
    }

    /**
     * 값이 from 인 칸을 앞에서부터 limit 개까지 to 로 바꾼다. 캐시 칸은 어느 앱의 파일인지 표시도 지운다.
     *
     * @param {?string} from  지금 값
     * @param {?string} to    새 값
     * @param {number}  limit 바꿀 최대 칸 수
     */
    function replace(from, to, limit) {
        for (var i = 0; i < state.ram.length && limit > 0; i++) {
            if (state.ram[i] !== from) continue;
            state.ram[i] = to;
            delete state.cached[i];
            limit--;
        }
    }

    /**
     * 앱을 켜거나 앞으로 가져온다. 자리가 모자라면 캐시를 먼저 버리고, 그다음 오래 안 쓴 앱을 SSD 로 옮긴다.
     *
     * @param {string} key 앱 키
     */
    function open(key) {
        var from = state.apps[key];
        var evicted = false;
        var swapped = false;
        var warm = false;

        if (from !== 'ram') {
            state.ram.forEach(function (cell, i) {
                if (cell === 'cache' && state.cached[i] === key) {
                    state.ram[i] = null;
                    delete state.cached[i];
                    warm = true;
                }
            });
            var size = APPS[key].size;
            var short = size - count(null);
            if (short > 0 && count('cache') > 0) {
                replace('cache', null, short);
                evicted = true;
            }
            while (count(null) < size) {
                var victim = Object.keys(APPS).filter(function (other) {
                    return other !== key && state.apps[other] === 'ram';
                }).sort(function (a, b) {
                    return state.seen[a] - state.seen[b];
                })[0];
                replace(victim, null, APPS[victim].size);
                state.apps[victim] = 'swap';
                swapped = true;
            }
            replace(null, key, size);
            state.apps[key] = 'ram';
        }

        state.front = key;
        state.seen[key] = ++state.clock;

        if (from === 'swap') state.last = 'back';
        else if (swapped) state.last = 'swap';
        else if (evicted) state.last = 'evict';
        else if (from === 'ram') state.last = 'switch';
        else state.last = warm ? 'warm' : 'open';

        finish(from === 'swap' || swapped);
    }

    /**
     * 큰 파일을 복사한다. 읽은 내용이 캐시가 되어 빈 칸을 한 칸만 남기고 채운다.
     */
    function copy() {
        replace(null, 'cache', count(null) - 1);
        state.last = 'copy';
        state.message = null;
        done('copy');
        draw();
    }

    /**
     * 앞에 있는 앱을 끈다. 앱이 쓰던 칸은 비고, 읽었던 파일(크기의 절반)이 캐시로 남는다.
     */
    function close() {
        var key = state.front;
        var kept = Math.floor(APPS[key].size / 2);
        for (var i = 0; i < state.ram.length; i++) {
            if (state.ram[i] !== key) continue;
            state.ram[i] = kept > 0 ? 'cache' : null;
            if (kept > 0) state.cached[i] = key;
            kept--;
        }
        state.apps[key] = 'off';
        state.front = null;
        state.last = 'close';
        state.message = null;
        draw();
    }

    /**
     * 앱을 연 결과를 화면에 낸다. SSD 를 오갔으면 잠시 버벅인 뒤 알린다.
     *
     * @param {boolean} slow SSD 를 오갔는지
     */
    function finish(slow) {
        var result = state.last;
        clearTimeout(timer);
        if (!slow) {
            state.message = ['fast', '바로 열렸어요'];
            if (result === 'evict') done('evict');
            draw();
            return;
        }
        state.message = ['run', '버벅… SSD를 오가는 중'];
        draw();
        timer = setTimeout(function () {
            state.message = ['slow', '한참 뒤에 열렸어요'];
            done(result === 'back' ? 'back' : 'swap');
            if (result === 'back') done('swap');
            draw();
        }, 1500);
    }

    /**
     * 해 볼 것 한 줄을 끝낸 것으로 표시한다.
     *
     * @param {string} goal data-goal 값
     */
    function done(goal) {
        document.querySelector('[data-goal="' + goal + '"]').classList.add('is-done');
    }

    /**
     * 아직 안 해 본 것을 할 수 있는 다음 버튼을 고른다.
     *
     * @returns {?string} data-act 값, 없으면 null
     */
    function next() {
        var goals = Array.prototype.map.call(
            document.querySelectorAll('[data-goal]:not(.is-done)'),
            function (item) {
                return item.dataset.goal;
            });
        var keys = Object.keys(APPS);
        var waiting = keys.filter(function (key) {
            return state.apps[key] !== 'ram';
        })[0];
        var away = keys.filter(function (key) {
            return state.apps[key] === 'swap';
        })[0];

        if (goals.indexOf('copy') > -1 && count(null) > 1) return 'copy';
        if (goals.indexOf('back') > -1 && away) return away;
        return goals.length && waiting ? waiting : null;
    }

    /**
     * 지금 상태를 화면에 그린다.
     */
    function draw() {
        var used = state.ram.length - count(null);
        var suggested = next();

        cells.forEach(function (cell, i) {
            var value = state.ram[i];
            cell.className = 'ram-grid__cell' + (value ? ' is-' + value : '');
            cell.textContent = value === 'os' ? '운영체제'
                : value === 'cache' ? '캐시'
                    : value ? APPS[value].name : '';
        });

        chips.forEach(function (chip) {
            chip.hidden = state.apps[chip.dataset.swap] !== 'swap';
        });
        none.hidden = Object.keys(APPS).some(function (key) {
            return state.apps[key] === 'swap';
        });

        appName.textContent = state.front ? APPS[state.front].name : '바탕 화면';
        msg.textContent = state.message ? state.message[1] : '';
        msg.className = 'ram-screen__msg' + (state.message ? ' is-' + state.message[0] : '');
        fill.style.width = used * 10 + '%';
        percent.textContent = used * 10 + '%';
        ready.textContent = '바로 쓸 수 있는 칸 ' + (count(null) + count('cache'));
        say.textContent = SAY[state.last];

        buttons.forEach(function (button) {
            var act = button.dataset.act;
            if (APPS[act]) {
                var where = state.apps[act];
                button.textContent = APPS[act].name
                    + (where === 'ram' ? ' 보기' : where === 'swap' ? ' 복귀' : ' 켜기');
                button.disabled = state.front === act;
            } else if (act === 'copy') {
                button.disabled = count(null) <= 1;
            } else if (act === 'close') {
                button.disabled = !state.front;
            }
            button.classList.toggle('is-next', act === suggested && !button.disabled);
        });
    }

    buttons.forEach(function (button) {
        button.addEventListener('click', function () {
            var act = button.dataset.act;
            if (act === 'reset') {
                reset();
                return;
            }
            clearTimeout(timer);
            if (APPS[act]) open(act);
            else if (act === 'copy') copy();
            else close();
        });
    });

    reset();
})();