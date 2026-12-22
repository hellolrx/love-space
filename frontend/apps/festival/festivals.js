import { toChinaDateISO } from '../shared/china-time.js';

export const festivals = [
    {
        date: '2026-12-22', revision: 'r3', name: '冬至', title: '今夜，想和你一起过冬',
        path: 'winter-solstice/2026/', cover: 'assets/night.webp'
    }
];

export function startFestival(identity, showHome) {
    const story = festivals.find(item => item.date === toChinaDateISO());
    if (!story) return false;
    const key = `festival:${identity}:${story.path}:${story.date}:${story.revision}`;
    if (localStorage.getItem(key)) return false;

    const frame = document.createElement('iframe');
    frame.title = story.title;
    frame.src = new URL(story.path, import.meta.url);
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;background:#162844;z-index:1000';
    const timeout = setTimeout(() => closeStory(false), 10000);
    function closeStory(watched) {
        clearTimeout(timeout);
        window.removeEventListener('message', receive);
        frame.remove();
        showHome();
        if (watched) localStorage.setItem(key, '1');
    }
    function receive(event) {
        if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
        if (event.data === 'festival:ready') clearTimeout(timeout);
        if (event.data === 'festival:done') closeStory(true);
        if (event.data === 'festival:error') closeStory(false);
    }
    window.addEventListener('message', receive);
    document.body.append(frame);
    return true;
}
