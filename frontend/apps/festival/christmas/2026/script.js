import { festivals, canOpenFestival } from '../../festivals.js';

const story = festivals.find(item => item.path === 'christmas/2026/');
const embedded = window.parent !== window;
const find = selector => document.querySelector(selector);
const main = find('main');

function exit(status) {
    if (embedded) window.parent.postMessage(`festival:${status}`, location.origin);
    else location.replace('../../');
}

function checkAccess() {
    if (story && canOpenFestival(story)) return true;
    main.hidden = true;
    exit('error');
    return false;
}

if (checkAccess()) {
    window.addEventListener('pageshow', checkAccess);
    window.addEventListener('storage', checkAccess);
    import('./content.js').then(({ greeting }) => start(greeting)).catch(() => exit('error'));
}

function start(greeting) {
    const video = find('video');
    const audio = find('audio');
    const sound = find('#sound');
    const retry = find('#retry');
    const gift = find('#gift');
    const scenes = [...document.querySelectorAll('section')];
    let timer;
    let retried = false;
    let finished = false;
    let leaving = false;

    function show(index) {
        scenes.forEach((scene, position) => {
            scene.hidden = position !== index;
            find('#steps').children[position].classList.toggle('current', position === index);
        });
        find('#steps').setAttribute('aria-label', `第 ${index + 1} 幕，共 ${scenes.length} 幕`);
        main.scrollTop = 0;
    }

    function leave() {
        if (leaving) return;
        leaving = true;
        clearTimeout(timer);
        video.pause();
        audio.pause();
        main.classList.add('leaving');
        setTimeout(() => exit('done'), 650);
    }

    function finishMovie() {
        if (finished || leaving) return;
        finished = true;
        clearTimeout(timer);
        video.pause();
        audio.pause();
        retry.hidden = true;
        gift.hidden = false;
        find('#room').classList.add('ready');
    }

    function watchProgress() {
        clearTimeout(timer);
        timer = setTimeout(finishMovie, 15000);
    }

    function playSound() {
        if (audio.muted) return;
        if (Math.abs(audio.currentTime - video.currentTime) > .15) audio.currentTime = video.currentTime;
        audio.play().catch(error => {
            if (error.name === 'AbortError') return;
            audio.muted = true;
            sound.setAttribute('aria-pressed', 'false');
        });
    }

    function playMovie() {
        if (finished || leaving) return;
        retry.hidden = true;
        watchProgress();
        playSound();
        video.play().catch(() => {
            if (finished || leaving) return;
            audio.pause();
            if (!retried) {
                retried = true;
                setTimeout(playMovie, 400);
            } else retry.hidden = false;
        });
    }

    sound.onclick = () => {
        audio.muted = !audio.muted;
        sound.setAttribute('aria-pressed', String(!audio.muted));
        if (!video.paused) playSound();
    };
    video.onplaying = playSound;
    video.onwaiting = () => {
        if (video.currentTime > 0) audio.pause();
    };
    video.onpause = () => audio.pause();
    video.ontimeupdate = () => {
        if (!finished && !leaving && !video.paused) watchProgress();
    };
    video.onended = video.onerror = finishMovie;
    retry.onclick = playMovie;
    find('#begin').onclick = () => {
        show(1);
        video.muted = true;
        video.src = 'assets/christmas-bubu.mp4';
        audio.src = 'assets/christmas-audio.m4a';
        playMovie();
    };
    gift.onclick = () => {
        show(2);
        sound.style.visibility = 'hidden';
    };
    find('#envelope').onclick = () => {
        find('#envelope').hidden = true;
        for (const paragraph of greeting) {
            const line = document.createElement('p');
            line.textContent = paragraph;
            find('#message').append(line);
        }
        find('article').hidden = find('#finish').hidden = false;
    };
    find('#skip').onclick = find('#finish').onclick = leave;
    for (let index = 0; index < 38; index++) {
        const flake = document.createElement('i');
        flake.style.left = `${Math.random() * 100}%`;
        flake.style.animationDuration = `${6 + Math.random() * 8}s`;
        flake.style.animationDelay = `${-14 * Math.random()}s`;
        find('.snow').append(flake);
    }
    show(0);
    main.hidden = false;
    if (embedded) window.parent.postMessage('festival:ready', location.origin);
}
