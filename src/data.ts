export const github = 'https://github.com/awaity'
export const site = 'https://awaity.github.io/'
export const projects = [
  {
    id: 'changan-tour',
    name: '长安行',
    info: '在三维长安城里，从明德门走到夜市。',
    tech: 'Vue 3 · TypeScript · Three.js',
    live: true,
  },
  {
    id: 'dev-workbench',
    name: '开发工作台',
    info: '把待办、文本处理、接口调试和格式转换放进同一个浏览器扩展。',
    tech: 'Vue 3 · TypeScript · IndexedDB',
    live: false,
  },
  {
    id: 'cookie-workbench',
    name: 'Cookie 工作台',
    info: '在 Chrome 和 Edge 里查看、筛选和编辑站点 Cookie。',
    tech: 'Vue 3 · Element Plus · Manifest V3',
    live: false,
  },
]
export const games = [
  {
    id: 'orbit-rush',
    name: '星环竞速',
    info: '穿过行星环和星云，驾驶飞船完成两圈竞速。',
    tech: 'Orbit Rush',
    live: true,
  },
  {
    id: 'storm-oar',
    name: '风暴归航',
    info: '在浪峰间找准灯塔，划过礁石密布的海面。',
    tech: 'Storm Oar',
    live: true,
  },
  {
    id: 'meridian-break',
    name: '破拆行动',
    info: '一场城市物理破拆与保险箱回收挑战。',
    tech: 'Meridian Break',
    live: true,
  },
  {
    id: 'game-collection',
    name: '弹幕小队',
    info: '冲出密集弹幕，回放每一次操作。',
    tech: 'Volley Run',
    live: true,
  },
]
export const library = [
  {
    title: 'Three.js',
    subtitle: '空间与光',
    text: '《长安行》里，时间变化可以把同一条街道从白昼带到灯火通明的夜市。这间房则把窗光和灯管的阴影提前算好，留出算力给列车、雨滴和镜头。',
    repo: 'changan-tour',
  },
  {
    title: 'Vue 3',
    subtitle: '界面与状态',
    text: '在开发工作台里，待办、历史记录和调试结果各有自己的生命周期。组件负责界面，IndexedDB 保存本地数据，关闭面板也不会丢掉上一次操作。',
    repo: 'dev-workbench',
  },
  {
    title: 'TypeScript',
    subtitle: '输入与回放',
    text: '按键、触摸和鼠标是不同的输入源。把它们整理成有时间顺序的动作，游戏就能在没有真实按键时，重放上一次挑战。',
    repo: 'game-collection',
  },
  {
    title: 'Web Audio',
    subtitle: '声音与节奏',
    text: '房间的电台没有音频文件。振荡器演奏旋律，滤波器把噪声变成窗外的雨。每个音符都有自己的起音和衰减。',
    repo: 'awaity-room',
  },
]
