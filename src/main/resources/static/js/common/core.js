/**
 * 저장소 · POST · 토스트
 *
 * window.CsFlow.storage · postJson · showToast 를 올린다. 다른 모듈보다 먼저 읽는다.
 */
(function () {
    'use strict';

    window.CsFlow = window.CsFlow || {};

    const storage = {
        available: (function () {
            try {
                localStorage.setItem('__csflow_probe__', '1');
                localStorage.removeItem('__csflow_probe__');
                return true;
            } catch (e) {
                return false;
            }
        })(),

        /**
         * localStorage 에서 값을 읽는다. 막혀 있으면 null.
         *
         * @param key 키
         * @returns 저장된 글. 없거나 읽을 수 없으면 null
         */
        get: function (key) {
            try {
                return localStorage.getItem(key);
            } catch (e) {
                return null;
            }
        },

        /**
         * localStorage 에 값을 쓴다.
         *
         * @param key 키
         * @param value 저장할 글
         * @returns 저장했으면 true, 막혀 있으면 false
         */
        set: function (key, value) {
            try {
                localStorage.setItem(key, value);
                return true;
            } catch (e) {
                return false;
            }
        },

        /**
         * localStorage 에서 값을 지운다. 막혀 있어도 예외를 내지 않는다.
         *
         * @param key 키
         */
        remove: function (key) {
            try {
                localStorage.removeItem(key);
            } catch (e) {
            }
        },

        /**
         * 저장된 JSON 을 읽는다.
         *
         * @param key 키
         * @returns 풀어낸 값. 없거나 깨졌으면 null
         */
        getJSON: function (key) {
            const raw = storage.get(key);
            if (raw === null) return null;
            try {
                return JSON.parse(raw);
            } catch (e) {
                return null;
            }
        },

        /**
         * 값을 JSON 으로 저장한다.
         *
         * @param key 키
         * @param value 저장할 값
         * @returns 저장했으면 true
         */
        setJSON: function (key, value) {
            return storage.set(key, JSON.stringify(value));
        }
    };

    /**
     * JSON 을 POST 로 보내고 응답 JSON 을 돌려준다. 응답이 실패 상태면 예외를 낸다.
     *
     * @param url 요청 주소
     * @param body 보낼 값. 없으면 본문 없이 보낸다
     * @returns 응답 JSON 으로 풀리는 Promise
     */
    function postJson(url, body) {
        const options = { method: 'POST' };
        if (body !== undefined) {
            options.headers = { 'Content-Type': 'application/json' };
            options.body = JSON.stringify(body);
        }
        return fetch(url, options).then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
        });
    }

    /**
     * 화면 아래에 알림을 잠깐 띄웠다가 지운다.
     *
     * @param message 알림 글
     */
    function showToast(message) {
        const toast = document.createElement('div');
        toast.className = 'share-toast';
        toast.textContent = message;
        document.body.appendChild(toast);

        requestAnimationFrame(function () {
            toast.classList.add('share-toast--visible');
        });

        setTimeout(function () {
            toast.classList.remove('share-toast--visible');
            setTimeout(function () {
                toast.remove();
            }, 300);
        }, 1500);
    }

    window.CsFlow.storage   = storage;
    window.CsFlow.postJson  = postJson;
    window.CsFlow.showToast = showToast;
})();