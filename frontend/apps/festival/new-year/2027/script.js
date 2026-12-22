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
    const gift = find('#gift');

    function show(index) {
        scenes.forEach((scene, position) => {
            scene.hidden = position !== index;
            steps.children[position].classList.toggle('current', position === index);
        });
        steps.setAttribute('aria-label', `第 ${index + 1} 幕，共 ${scenes.length} 幕`);
        main.scrollTop = 0;
    }

    function play() {
        video.play();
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
    };
    video.onended = () => {
        gift.hidden = false;
    };
    gift.onclick = () => {
        video.pause();
        sound.style.visibility = 'hidden';
        show(2);
    };
    find('#envelope').onclick = () => {
        find('#envelope').hidden = true;
        find('article').hidden = find('#finish').hidden = false;
    };
    find('#finish').onclick = () => {
        exit('done');
    };
    show(0);
    main.hidden = false;
    if (embedded) window.parent.postMessage('festival:ready', location.origin);
}
