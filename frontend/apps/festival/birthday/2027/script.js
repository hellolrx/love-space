import { festivals, canOpenFestival } from '../../festivals.js';

const story = festivals.find(item => item.path === 'birthday/2027/');
const find = selector => document.querySelector(selector);
const main = find('main');
const video = find('video');
const embedded = window.parent !== window;
let microphone;

function exit(status) {
    stopListening();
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
            find('#cake h2').textContent = '给我的乖一二坐上bb椅';
            gift.textContent = '一起去许愿';
            return;
        }
        show(2);
    };
    setupWishes();
    find('#to-hug').onclick = () => show(3);
    setupHug();
    find('#to-letter').onclick = () => show(4);
    find('#envelope').onclick = async event => {
        event.currentTarget.disabled = true;
        const delivery = find('#delivery');
        delivery.classList.add('opening');
        await Promise.allSettled(delivery.getAnimations({ subtree: true }).map(animation => animation.finished));
        delivery.hidden = true;
        find('article').hidden = find('#finish').hidden = false;
        main.scrollTop = 0;
    };
    find('#finish').onclick = () => exit('done');
    show(0);
    main.hidden = false;
    if (embedded) window.parent.postMessage('festival:ready', location.origin);
}

function stopListening() {
    if (!microphone) return;
    cancelAnimationFrame(microphone.frame);
    microphone.stream?.getTracks().forEach(track => track.stop());
    microphone.context.close();
    microphone = null;
    find('#mic').textContent = '开启麦克风吹蜡烛';
    find('#wishes p').textContent = '轻点星星，也能吹灭蜡烛哦';
}

function setupWishes() {
    const scene = find('#wishes');
    const hint = find('#wishes p');
    const mic = find('#mic');
    const candles = [...scene.querySelectorAll('.candles button')];
    const wishes = ['第一口气，吹来甜甜的梦', '第二口气，吹来满满的好运', '愿望收好啦，布布替你保密！'];
    let blown = 0;
    find('#light').onclick = () => {
        scene.classList.add('blowing');
        find('#light').hidden = true;
        find('.candles').hidden = false;
        mic.hidden = !navigator.mediaDevices?.getUserMedia || !window.AudioContext;
        hint.textContent = mic.hidden ? '轻点星星，一支支吹灭吧' : '轻点星星，或开启麦克风吹一吹';
    };
    for (const candle of candles) {
        candle.onclick = () => {
            candle.disabled = true;
            find('#wishes h2').textContent = wishes[blown++];
            if (blown !== candles.length) return;
            stopListening();
            scene.classList.replace('blowing', 'fulfilled');
            mic.hidden = true;
            hint.textContent = '还有一份暖乎乎的礼物在等你。';
            find('#to-hug').hidden = false;
        };
    }
    mic.onclick = async () => {
        if (microphone) return stopListening();
        let session;
        try {
            session = { context: new AudioContext() };
            microphone = session;
            mic.textContent = '取消开启';
            await session.context.resume();
            if (session !== microphone) return;
            const stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: false, autoGainControl: true } });
            if (session !== microphone) {
                stream.getTracks().forEach(track => track.stop());
                return;
            }
            session.stream = stream;
            stream.getAudioTracks()[0].onended = stopListening;
            if (session.context.state !== 'running') await session.context.resume();
            if (session !== microphone) return;
            const analyser = session.context.createAnalyser();
            session.context.createMediaStreamSource(stream).connect(analyser);
            mic.textContent = '关闭麦克风';
            hint.textContent = '轻轻吹一吹，或说句话试试吧';
            const samples = new Float32Array(analyser.fftSize);
            const threshold = .003;
            let lastFrame = performance.now();
            let audibleMs = 0;
            let nextCandleAt = 0;
            function listen(now) {
                analyser.getFloatTimeDomainData(samples);
                let energy = 0;
                for (const sample of samples) energy += sample * sample;
                const volume = Math.sqrt(energy / samples.length);
                const elapsed = Math.min(50, Math.max(0, now - lastFrame));
                lastFrame = now;
                if (now >= nextCandleAt) {
                    audibleMs = Math.max(0, audibleMs + (volume >= threshold ? elapsed : -elapsed));
                }
                if (audibleMs >= 70 && volume >= threshold) {
                    candles.find(candle => !candle.disabled)?.click();
                    audibleMs = 0;
                    nextCandleAt = now + 400;
                }
                if (session === microphone) session.frame = requestAnimationFrame(listen);
            }
            session.frame = requestAnimationFrame(listen);
        } catch {
            if (session && session !== microphone) return;
            stopListening();
            hint.textContent = '麦克风没开启，点星星也能吹灭哦';
        }
    };
    window.addEventListener('pagehide', stopListening);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopListening();
    });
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
