import { isSameChinaDay, toChinaDateISO } from '../shared/china-time.js';

export const festivals = [
    {
        date: '2026-12-22', revision: 'r3', name: '冬至', title: '今夜，想和你一起过冬',
        path: 'winter-solstice/2026/', cover: 'assets/night.webp'
    },
    {
        date: '2026-12-25', revision: 'r1', name: '圣诞', title: '和你一起欢迎圣诞老啵',
        path: 'christmas/2026/', cover: 'assets/christmas-town.webp',
        lockedMessage: '圣诞礼物还在准备中，12 月 25 日再来拆开吧。'
    },
    {
        date: '2027-01-01', revision: 'r1', name: '元旦', title: '我们一起迈向新的一年',
        path: 'new-year/2027/', cover: 'assets/new-year-home.webp',
        lockedMessage: '新年礼物还在准备中，2027 年 1 月 1 日再来拆开吧。'
    },
    {
        date: '2027-01-14', revision: 'r1', name: '生日', title: '出生的时候布布来看你啦',
        path: 'birthday/2027/', cover: 'assets/birthday-cover.webp',
        lockedMessage: '小一二的生日礼物，1 月 14 日才可以拆哦。'
    }
];

// 新增节日时，收藏馆和故事入口都要调用此规则：提前只展示封面，只有 Gogo 可调试；北京时间到期后永久开放。
export function canOpenFestival(story) {
    if (toChinaDateISO() >= story.date) return true;
    try {
        const auth = JSON.parse(localStorage.getItem('love-space-auth'));
        return auth?.loggedIn === true && auth.identity === 'Gogo' && !!auth.loginDate && isSameChinaDay(auth.loginDate);
    } catch {
        return false;
    }
}

export function startFestival(identity, showHome) {
    if (identity !== 'Gigi') return false;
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
