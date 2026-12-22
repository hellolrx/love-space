import { festivals, canOpenFestival } from '../../festivals.js';

const story = festivals.find(item => item.path === 'new-year/2027/');
const embedded = window.parent !== window;
const find = selector => document.querySelector(selector);
const main = find('main');
const video = find('video');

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
    const retry = find('#retry');
    const gift = find('#gift');
    let timer;

    function show(index) {
        scenes.forEach((scene, position) => {
            scene.hidden = position !== index;
            steps.children[position].classList.toggle('current', position === index);
        });
        steps.setAttribute('aria-label', `第 ${index + 1} 幕，共 ${scenes.length} 幕`);
        main.scrollTop = 0;
    }

    function offerRetry() {
        clearTimeout(timer);
        retry.hidden = false;
        gift.hidden = false;
    }

    function play() {
        retry.hidden = true;
        clearTimeout(timer);
        timer = setTimeout(offerRetry, 15000);
        video.play().catch(offerRetry);
    }

    sound.onclick = () => {
        video.muted = !video.muted;
        sound.setAttribute('aria-pressed', String(!video.muted));
    };
    find('#begin').onclick = () => {
        show(1);
        video.poster = 'assets/fireworks.webp';
        video.src = 'assets/fireworks-bubu.mp4';
        play();
    };
    video.onplaying = () => {
        clearTimeout(timer);
        retry.hidden = true;
    };
    video.onwaiting = () => {
        clearTimeout(timer);
        timer = setTimeout(offerRetry, 15000);
    };
    video.onpause = () => {
        if (!video.ended) offerRetry();
    };
    video.onerror = offerRetry;
    video.onended = () => {
        clearTimeout(timer);
        retry.hidden = true;
        gift.hidden = false;
    };
    retry.onclick = () => {
        if (video.error) video.load();
        play();
    };
    gift.onclick = () => {
        clearTimeout(timer);
        video.pause();
        sound.style.visibility = 'hidden';
        show(2);
    };
    find('#envelope').onclick = () => {
        find('#envelope').hidden = true;
        find('article').hidden = find('#finish').hidden = false;
    };
    find('#skip').onclick = find('#finish').onclick = () => {
        clearTimeout(timer);
        exit('done');
    };
    show(0);
    main.hidden = false;
    if (embedded) window.parent.postMessage('festival:ready', location.origin);
}
