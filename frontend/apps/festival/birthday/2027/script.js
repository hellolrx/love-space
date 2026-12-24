import { festivals, canOpenFestival } from '../../festivals.js';

const story = festivals.find(item => item.path === 'birthday/2027/');
const find = selector => document.querySelector(selector);
const main = find('main');
const video = find('video');
const embedded = window.parent !== window;

function exit(status) {
    video.pause();
    main.hidden = true;
    if (embedded) window.parent.postMessage(`festival:${status}`, location.origin);
    else location.replace('../../');
}

function checkAccess() {
    if (story && canOpenFestival(story)) return true;
    exit('error');
    return false;
}

if (checkAccess()) {
    window.addEventListener('pageshow', checkAccess);
    window.addEventListener('storage', checkAccess);
    start();
}

function start() {
    const scenes = [...document.querySelectorAll('section')];
    const steps = find('#steps');
    const sound = find('#sound');
    const gift = find('#gift');

    function show(index) {
        scenes.forEach((scene, position) => {
            scene.hidden = position !== index;
            steps.children[position].classList.toggle('current', position === index);
        });
        steps.setAttribute('aria-label', `第 ${index + 1} 幕，共 ${scenes.length} 幕`);
        main.scrollTop = 0;
    }

    sound.onclick = () => {
        video.muted = !video.muted;
        sound.setAttribute('aria-pressed', String(!video.muted));
    };
    video.onended = video.onerror = () => {
        gift.hidden = false;
    };
    find('#begin').onclick = () => {
        show(1);
        video.poster = 'assets/birthday-poster.webp';
        video.src = 'assets/birthday-bubu.mp4';
        video.play().catch(() => { gift.hidden = false; });
    };
    gift.onclick = () => {
        video.pause();
        sound.hidden = true;
        if (!find('#cake').classList.contains('tasted')) {
            find('#cake').classList.add('tasted');
            find('#cake h2').textContent = '啊呜！小啵嘴角沾了点奶油～';
            gift.textContent = '分布布一口，一起去许愿';
            return;
        }
        show(2);
    };
    const wishes = ['第一口气，吹来甜甜的梦', '第二口气，吹来满满的好运', '愿望收好啦，布布替你保密！'];
    let blown = 0;
    for (const candle of document.querySelectorAll('.candles button')) {
        candle.onclick = () => {
            candle.disabled = true;
            find('#wishes h2').textContent = wishes[blown++];
            if (blown === wishes.length) {
                find('#wishes p').textContent = '还有一份暖乎乎的礼物在等你。';
                find('#to-hug').hidden = false;
            }
        };
    }
    find('#to-hug').onclick = () => show(3);
    setupHug();
    find('#to-letter').onclick = () => show(4);
    find('#envelope').onclick = () => {
        find('#envelope').hidden = true;
        find('article').hidden = find('#finish').hidden = false;
    };
    find('#finish').onclick = () => exit('done');
    show(0);
    main.hidden = false;
    if (embedded) window.parent.postMessage('festival:ready', location.origin);
}

function setupHug() {
    const hug = find('#hug');
    const hold = find('#hold');
    const duration = 1600;
    hug.style.setProperty('--hold-duration', `${duration}ms`);
    let timer;
    function begin() {
        if (timer || hold.hidden) return;
        hug.classList.add('holding');
        timer = setTimeout(() => {
            hug.classList.add('together');
            find('#hug h2').textContent = '抱紧啦，生日快乐呀！';
            find('.pair').removeAttribute('aria-hidden');
            find('.pair img:last-child').alt = '咱俩天下第一好';
            hold.textContent = '抱紧啦　♡';
        }, duration);
    }
    function cancel() {
        clearTimeout(timer);
        timer = null;
        if (!hug.classList.contains('together')) {
            hug.classList.remove('holding');
        } else {
            hold.hidden = true;
            find('#to-letter').hidden = false;
        }
    }
    hug.oncontextmenu = event => event.preventDefault();
    hold.addEventListener('touchend', event => event.preventDefault(), { passive: false });
    hold.onpointerdown = event => {
        if (!event.isPrimary || event.button !== 0) return;
        hold.setPointerCapture(event.pointerId);
        begin();
    };
    hold.onpointerup = hold.onpointercancel = hold.onlostpointercapture = cancel;
    hold.onkeydown = event => {
        if (event.key === ' ' || event.key === 'Enter') {
            event.preventDefault();
            begin();
        }
    };
    hold.onkeyup = hold.onblur = cancel;
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', cancel);
}
