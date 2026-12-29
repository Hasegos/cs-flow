/**
 * 휴지통 화면. 파일을 버리고, 비우고, 덮어쓰고, 포맷한 뒤 복구해 보며 디스크 속 변화를 보여준다.
 */
(function () {
    'use strict';

    var ME = 5;
    var SAY = {
        start: '이 가족사진을 지워 볼게요. 아래 "디스크 속"이 어떻게 바뀌는지 보세요.',
        trash: '휴지통은 아직 지운 게 아니에요. 카드에 "버림" 표시만 했어요.',
        empty: '목록 카드가 사라졌어요. 그런데 책을 보세요. 그대로 있죠?',
        ssd: 'SSD는 TRIM으로 빈 자리를 곧 정리해요. 책까지 치워졌어요.',
        save: '새 파일이 그 자리에 저장됐어요. 예전 내용은 덮였어요.',
        quick: '빠른 포맷은 카드만 전부 없애요. 책은 그대로예요.',
        full: '전체 포맷은 모든 자리에 0을 써요. 시간이 오래 걸리는 이유예요.',
        back: '되살아났어요! 카드가 없어도 책이 남아 있으면 읽어서 꺼낼 수 있거든요.',
        fail: '되살릴 내용이 없어요. 이번엔 진짜 지워졌어요.'
    };
    var NEXT = {
        start: 'trash', trash: 'empty', empty: 'recover', ssd: 'recover', save: 'recover',
        quick: 'recover', full: 'recover', back: 'save', fail: 'reset'
    };

    var say = document.getElementById('lifeSay');
    if (!say) return;

    var file = document.getElementById('lifeFile');
    var bin = document.getElementById('lifeBin');
    var msg = document.getElementById('lifeMsg');
    var card = document.getElementById('lifeCard');
    var slots = document.querySelectorAll('#lifeShelf .life-shelf__slot');
    var buttons = document.querySelectorAll('[data-act]');
    var disks = document.querySelectorAll('[data-disk]');

    var disk = 'hdd';
    var state;
    var timer;

    /**
     * 처음 상태로 되돌린다.
     */
    function reset() {
        clearTimeout(timer);
        state = {
            card: 'file', data: [], free: {}, last: 'start', message: null, cause: null
        };
        for (var i = 0; i < slots.length; i++) state.data.push('old');
        draw();
    }

    /**
     * 지금 상태를 화면에 그린다.
     */
    function draw() {
        var gone = state.card === 'gone';
        var trashed = state.card === 'trash';
        var found = state.last === 'back';

        file.classList.toggle('is-trash', trashed);
        file.classList.toggle('is-gone', gone && !found);
        bin.classList.toggle('is-full', trashed);
        card.classList.toggle('is-trash', trashed);
        card.classList.toggle('is-gone', gone);
        card.textContent = gone ? '목록 카드 없음' + (found ? ' (책에서 직접 읽었어요)' : '')
            : '목록 카드: 가족사진 → 6번째 자리' + (trashed ? ' (버림)' : '');

        slots.forEach(function (slot, i) {
            var data = state.data[i];
            slot.classList.toggle('is-free', !!state.free[i]);
            slot.classList.toggle('is-zero', data === 'zero');
            slot.classList.toggle('is-new', data === 'new');
            slot.firstElementChild.textContent = data === 'zero' ? '0' : '';
        });

        msg.textContent = state.message ? state.message[1] : '';
        msg.className = 'life-screen__msg'
            + (state.message ? ' is-on is-' + state.message[0] : '');
        say.textContent = SAY[state.last];
        say.parentElement.classList.toggle('is-wow', found);
        drawButtons();
    }

    /**
     * 지금 누를 수 있는 버튼만 켜고, 다음에 눌러 볼 버튼을 강조한다.
     */
    function drawButtons() {
        var gone = state.card === 'gone';
        var can = {
            trash: state.card === 'file',
            empty: state.card === 'trash',
            save: gone && state.data[ME] !== 'new',
            recover: gone,
            quick: true,
            full: state.data.some(function (data) {
                return data !== 'zero';
            }),
            reset: true
        };
        buttons.forEach(function (button) {
            var act = button.dataset.act;
            button.disabled = !can[act];
            button.classList.toggle('is-next', act === NEXT[state.last] && can[act]);
        });
    }

    /**
     * 복구 프로그램을 돌린다. 잠시 뒤 내 사진 자리에 내용이 남아 있으면 되살린다.
     */
    function recover() {
        var cause = state.cause;
        state.message = ['run', '복구 프로그램이 찾는 중…'];
        timer = setTimeout(function () {
            var found = state.data[ME] === 'old';
            state.message = found ? ['ok', '사진이 되살아났어요'] : ['no', '찾은 파일 0개'];
            state.last = found ? 'back' : 'fail';
            var goal = document.querySelector('[data-goal="' + cause + '"]');
            if (goal) goal.classList.add('is-done');
            draw();
        }, 900);
    }

    /**
     * 버튼(data-act)마다 상태를 바꾸는 일.
     */
    var ACT = {
        trash: function () {
            state.card = 'trash';
            state.last = 'trash';
        },
        empty: function () {
            state.card = 'gone';
            state.free[ME] = true;
            state.cause = 'empty';
            state.last = 'empty';
            if (disk === 'ssd') {
                state.data[ME] = 'zero';
                state.last = 'ssd';
            }
        },
        save: function () {
            state.data[ME] = 'new';
            delete state.free[ME];
            state.cause = 'save';
            state.last = 'save';
        },
        quick: function () {
            state.card = 'gone';
            state.cause = 'quick';
            state.last = disk === 'ssd' ? 'ssd' : 'quick';
            state.data.forEach(function (data, i) {
                state.free[i] = true;
                if (disk === 'ssd') state.data[i] = 'zero';
            });
        },
        full: function () {
            state.card = 'gone';
            state.data = state.data.map(function () {
                return 'zero';
            });
            state.free = {};
            state.cause = 'full';
            state.last = 'full';
        },
        recover: recover
    };

    buttons.forEach(function (button) {
        button.addEventListener('click', function () {
            if (button.dataset.act === 'reset') {
                reset();
                return;
            }
            clearTimeout(timer);
            state.message = null;
            ACT[button.dataset.act]();
            draw();
        });
    });

    disks.forEach(function (button) {
        button.addEventListener('click', function () {
            disk = button.dataset.disk;
            disks.forEach(function (other) {
                other.classList.toggle('is-on', other === button);
                other.setAttribute('aria-pressed', String(other === button));
            });
            reset();
        });
    });

    reset();
})();