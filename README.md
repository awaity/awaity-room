# Awaity · Room 01

[进入房间](https://awaity.github.io/awaity-room/) · [GitHub](https://github.com/awaity)

![Awaity 的房间](docs/1280-room.webp)

一间窗外有夜间列车的 3D 公寓。电脑里有长安行和两个浏览器扩展，卡带架放着四款网页游戏，书架里是开发手记。房间里的收音机可以播放实时合成的音乐，盆景下藏着一张车票。

## 探索

- 拖动环视，点击物品靠近。底部可以切换门口、书桌、书架，或直接打开目录。
- `1` `2` `3` 切换视角；在门口用 `WASD` 或方向键走动。`L` 打开作品，`M` 切换声音，`H` 隐藏控制栏，`?` 打开目录。
- `Esc` 返回，左右键可以翻阅作品、卡带或手记。

## 本地开发

使用 Node.js 22.18+、pnpm 11，推荐支持 WebGL 2 的现代浏览器。

```sh
pnpm install --frozen-lockfile
pnpm dev --port 5198
```

`src/data.ts` 管理作品和手记。`src/scene.ts` 负责镜头、点击和移动，`src/prints.ts` 和 `src/window.ts` 绘制屏幕与车窗。声音在 `src/radio.ts` 内用 Web Audio 合成，默认关闭。

`public/room.bin` 已包含几何体和光照，普通构建不需要原生编译器。更改 `tools/room.mjs`、`tools/objects.mjs` 或 `tools/lighting.c` 后，在有 GCC 和 OpenMP 的 Linux 环境执行 `pnpm bake 36` 重新生成。建议使用 `pnpm build` 做类型检查和构建。

在本地开发服务运行时，另开终端执行 `pnpm exec playwright install chromium`、`pnpm test`，也可通过 `ROOM_URL` 指定被测网址。`pnpm deploy` 构建并发布到 `gh-pages` 根目录。

## 来源

视觉构图和物件探索的灵感来自 Meng To 的 [Room 07](https://mengto.com/) 与 [X 演示](https://x.com/MengTo/status/2131663119051350087)。模型、光照、窗外景物、交互和音频为本项目制作，未包含原站模型及演示视频。项目预览来自 Awaity 的长安行、星环竞速、风暴归航及破拆行动实机画面。
