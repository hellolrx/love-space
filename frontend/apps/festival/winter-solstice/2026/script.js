import { wishes, letter } from './content.js';

const find = selector => document.querySelector(selector);
const scenes = [...document.querySelectorAll('section')];
const music = find('#music');
const sound = find('#sound');
const video = find('video');
const embedded = window.parent !== window;
let enabled = true;
let leaving = false;

function notify(status) {
    if (embedded) window.parent.postMessage(`festival:${status}`, location.origin);
}

function leave() {
    if (leaving) return;
    leaving = true;
    document.body.classList.add('leaving');
    const fade = setInterval(() => { music.volume = Math.max(0, music.volume - .05); }, 50);
    setTimeout(() => {
        clearInterval(fade);
        music.pause();
        if (embedded) notify('done');
        else location.replace('../../');
    }, 800);
}

function playMusic() {
    if (enabled && !leaving) music.play().catch(() => sound.setAttribute('aria-pressed', 'false'));
}
music.volume = .65;
music.onplaying = () => sound.setAttribute('aria-pressed', 'true');
music.onpause = () => sound.setAttribute('aria-pressed', 'false');
sound.onclick = () => {
    enabled = music.paused;
    if (enabled) playMusic();
    else music.pause();
};
document.addEventListener('visibilitychange', () => {
    if (document.hidden) music.pause();
    else if (enabled && !leaving && document.body.dataset.scene !== 'night') playMusic();
});
find('#skip').onclick = leave;

function show(index) {
    scenes.forEach((scene, position) => {
        scene.hidden = position !== index;
        find('#steps').children[position].classList.toggle('current', position === index);
    });
    find('#steps').setAttribute('aria-label', `第 ${index + 1} 幕，共 4 幕`);
    document.body.dataset.scene = scenes[index].id;
}

function scatter(container, amount, symbol) {
    for (let index = 0; index < amount; index++) {
        const particle = document.createElement('span');
        particle.textContent = symbol;
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.top = `${Math.random() * 100}%`;
        particle.style.fontSize = `${6 + Math.random() * 12}px`;
        particle.style.animationDuration = `${5 + Math.random() * 10}s`;
        particle.style.animationDelay = `${-15 * Math.random()}s`;
        container.append(particle);
    }
}
scatter(find('#sky'), 35, '✦');
scatter(find('#snow'), 48, '•');

const bowl = find('#bowl');
let eaten = 0;
let movieTimeout;
function serve() {
    if (!bowl.hidden) return;
    clearTimeout(movieTimeout);
    video.pause();
    find('#sweets').classList.add('served');
    bowl.hidden = false;
    find('#wish').textContent = '点一点汤圆，尝尝里面藏着什么。';
    find('#count').textContent = `0 / ${wishes.length}`;
}
find('#begin').onclick = () => {
    playMusic();
    show(1);
    movieTimeout = setTimeout(serve, 10000);
    video.onended = serve;
    video.onerror = serve;
    video.play().catch(serve);
};
wishes.forEach(([name, text], index) => {
    const ball = document.createElement('button');
    ball.setAttribute('aria-label', `${name}汤圆`);
    ball.textContent = ['•ᴗ•', 'ᵔ◡ᵔ', '•ω•', '˘ᴗ˘', '•ᵕ•'][index];
    ball.onclick = () => {
        ball.disabled = true;
        eaten++;
        find('#wish').textContent = `${name} ♡\n${text}`;
        find('#count').textContent = `${eaten} / ${wishes.length}`;
        if (eaten === wishes.length) {
            find('#count').hidden = true;
            find('#more').hidden = false;
        }
    };
    bowl.append(ball);
});
find('#more').onclick = () => show(2);

const paper = find('article');
const lines = find('#lines');
let writing;
function unfold() {
    clearInterval(writing);
    lines.classList.add('open');
    find('#read').hidden = true;
    find('#keep').hidden = false;
}
find('.envelope').onclick = () => {
    find('.envelope').hidden = true;
    find('#invitation').hidden = true;
    paper.hidden = false;
    for (const text of letter) {
        const line = document.createElement('p');
        line.textContent = text;
        lines.append(line);
    }
    let next = 0;
    const write = () => {
        lines.children[next++].classList.add('visible');
        if (next === letter.length) unfold();
    };
    writing = setInterval(write, 1800);
    write();
};
paper.onclick = unfold;
find('#keep').onclick = () => show(3);

const heart = find('#heart');
let hugging;
document.addEventListener('contextmenu', event => event.preventDefault());
document.addEventListener('selectstart', event => event.preventDefault());
document.addEventListener('dragstart', event => event.preventDefault());
function release() {
    clearTimeout(hugging);
    hugging = null;
    if (!heart.disabled) document.body.classList.remove('holding');
}
function hold() {
    if (hugging || heart.disabled) return;
    document.body.classList.add('holding');
    hugging = setTimeout(() => {
        heart.disabled = true;
        document.body.classList.add('together');
        find('#hug h2').textContent = '抱紧啦，冬至快乐！';
        find('#snow').replaceChildren();
        scatter(find('#snow'), 42, '♥');
        navigator.vibrate?.(45);
        setTimeout(leave, 3600);
    }, 2000);
}
heart.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    heart.setPointerCapture(event.pointerId);
    hold();
};
heart.onlostpointercapture = release;
heart.oncontextmenu = event => event.preventDefault();
heart.onkeydown = event => {
    if (event.key === ' ' || event.key === 'Enter') hold();
};
heart.onkeyup = heart.onblur = window.onblur = release;
show(0);
const cover = find('.landscape');
cover.decode().then(() => notify('ready')).catch(() => notify('error'));
