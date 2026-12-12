<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import {
  BookOpen,
  DoorOpen,
  Laptop,
  Volume2,
  VolumeX,
  Menu,
  Radio,
  User,
  Gamepad2,
  X,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  Leaf,
  Play,
  Pause,
  KeyRound,
  CodeXml,
  Music2,
  Check,
} from '@lucide/vue'
import { games, projects, library, github, site } from './data'
import { Station } from './radio'
import type { Item, View } from './scene'

const canvas = ref<HTMLCanvasElement>(),
  dialog = ref<HTMLDialogElement>()
let room: Awaited<ReturnType<typeof import('./scene').makeRoom>> | undefined
const station = new Station()
const ready = ref(false),
  fallback = ref(false),
  playing = ref(false),
  volume = ref(0.46),
  menu = ref(false),
  hidden = ref(false)
const view = ref<View>('home'),
  active = ref<Item | null>(null),
  cursor = ref<Item | null>(null),
  tip = ref({ x: 0, y: 0 }),
  index = ref(0)
const solved = ref(false),
  code = ref(''),
  wrong = ref(false),
  notice = ref('')
const controls = [
  ['home', '门口', DoorOpen],
  ['desk', '书桌', Laptop],
  ['alcove', '书架', BookOpen],
] as const
const items = {
  profile: ['关于我', User],
  projects: ['作品目录', Laptop],
  games: ['游戏卡带', Gamepad2],
  books: ['技能手记', BookOpen],
  radio: ['夜间电台', Radio],
  bonsai: ['盆景下的纸条', Leaf],
} as const
const pages = computed(() =>
  active.value === 'projects' ? projects : active.value === 'games' ? games : library,
)
const work = computed(() => (active.value === 'projects' ? projects : games)[index.value])
const leaf = computed(() => library[index.value])
const cover = computed(() => work.value?.id !== 'game-collection' && work.value?.live)
let timer: number | undefined
function hover(item: Item | null, x: number, y: number) {
  cursor.value = item
  tip.value = { x: Math.min(innerWidth - 144, x + 16), y: Math.min(innerHeight - 58, y + 16) }
}
function move(next: View) {
  menu.value = false
  hidden.value = false
  view.value = next
  room?.go(next)
}
function close() {
  clearTimeout(timer)
  dialog.value?.close()
  active.value = null
  wrong.value = false
  code.value = ''
  move(view.value)
}
function choose(item: Item) {
  if (active.value) return
  menu.value = false
  active.value = item
  index.value = 0
  hover(null, 0, 0)
  room?.go(item)
  timer = window.setTimeout(
    async () => {
      await nextTick()
      if (active.value) dialog.value?.showModal()
    },
    fallback.value || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 605,
  )
}
function step(n: number) {
  index.value = (index.value + n + pages.value.length) % pages.value.length
}
async function toggle() {
  try {
    if (playing.value) await station.pause()
    else await station.play()
    playing.value = !playing.value
    room?.tune(playing.value)
    notice.value = ''
  } catch {
    notice.value = '当前浏览器未能开启声音'
  }
}
function unlock() {
  if (code.value.replace(/\D/g, '') !== '884') {
    wrong.value = true
    return
  }
  solved.value = true
  room?.unlock()
  station.express = true
  if (!playing.value) void toggle()
}
function key(e: KeyboardEvent) {
  if (e.ctrlKey || e.altKey || e.metaKey || e.target instanceof HTMLInputElement) return
  if (active.value) {
    if (['games', 'projects', 'books'].includes(active.value)) {
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'ArrowRight') step(1)
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    }
    return
  }
  if (e.key === 'Escape') menu.value ? (menu.value = false) : move('home')
  if (e.key === '?') menu.value = !menu.value
  if (e.key.toLowerCase() === 'm') void toggle()
  if (e.key.toLowerCase() === 'l') choose('projects')
  if (e.key.toLowerCase() === 'h') hidden.value = !hidden.value
  if (['1', '2', '3'].includes(e.key)) move(controls[+e.key - 1][0])
}
onMounted(async () => {
  window.addEventListener('keydown', key)
  try {
    const { makeRoom } = await import('./scene')
    room = await makeRoom(canvas.value!, (item) => (menu.value ? (menu.value = false) : choose(item)), hover)
  } catch (error) {
    console.warn('3D unavailable', error)
    fallback.value = menu.value = true
  }
  ready.value = true
})
onUnmounted(() => {
  clearTimeout(timer)
  window.removeEventListener('keydown', key)
  room?.dispose()
  station.close()
})
</script>

<template>
  <main :class="{ fallback }">
    <canvas ref="canvas" aria-label="Awaity 的 3D 房间" :class="{ pointer: cursor, blocked: active }" />
    <div class="lens" />
    <div v-if="!ready" class="splash" role="status">
      <div><span>AWAITY</span><span>ROOM 01</span></div>
      <strong>夜间电台</strong>
      <div class="frequencies">
        <i v-for="i in 56" :key="i" :style="{ animationDelay: -Math.sin(i) * 2 + 's' }" />
      </div>
      <div><span>FM</span><span>88.4 MHz</span></div>
    </div>
    <template v-else-if="!hidden && !active">
      <button class="identity" aria-label="关于 Awaity" @click="choose('profile')">
        <img src="/mark.svg" width="31" height="31" alt="" />Awaity
      </button>
      <div v-if="cursor && !menu" class="tip" :style="{ left: tip.x + 'px', top: tip.y + 'px' }">
        {{ items[cursor][0] }}
      </div>
      <nav aria-label="房间控制">
        <template v-if="!fallback">
          <button
            v-for="[id, name, icon] in controls"
            :key="id"
            :data-tip="name"
            :aria-label="name"
            :aria-pressed="view === id"
            @click="move(id)"
          >
            <component :is="icon" />
          </button>
          <b />
        </template>
        <button
          :aria-label="playing ? '静音' : '打开声音'"
          :data-tip="playing ? '静音' : '打开声音'"
          :aria-pressed="playing"
          @click="toggle"
        >
          <component :is="playing ? Volume2 : VolumeX" />
        </button>
        <button aria-label="房间目录" :aria-expanded="menu" data-tip="房间目录" @click="menu = !menu">
          <component :is="menu ? X : Menu" />
        </button>
      </nav>
      <aside v-if="menu" class="directory">
        <header><span>Awaity</span><small>ROOM 01</small></header>
        <button v-for="([name, icon], id) in items" :key="id" @click="choose(id)">
          <component :is="icon" />{{ name }}<ChevronRight />
        </button>
      </aside>
    </template>
    <div v-if="notice" role="status" class="notice">{{ notice }}</div>
    <dialog
      ref="dialog"
      @cancel.prevent="close"
      @click.self="close"
      :aria-label="active ? items[active][0] : ''"
      :class="active"
    >
      <article v-if="active">
        <header>
          <component :is="items[active][1]" />{{ items[active][0]
          }}<button aria-label="返回房间" @click="close"><X /></button>
        </header>
        <section v-if="active === 'profile'">
          <h1>Awaity</h1>
          <p>Stay Hungry, Stay Foolish.</p>
          <p>
            我做浏览器里的小世界，也做日常写代码用的工具。从唐代长安，到一场穿越行星环的竞速，都是我的网页实验。
          </p>
          <a :href="github" target="_blank" rel="noopener">GitHub · @awaity <ArrowUpRight /></a>
        </section>
        <section v-else-if="active === 'projects' || active === 'games'" :key="work.id">
          <img v-if="cover" :src="`./photos/${work.id}.webp`" :alt="work.name + ' 实机画面'" />
          <div v-else class="type"><CodeXml />{{ work.id }}</div>
          <small>{{ work.tech }}</small>
          <h1>{{ work.name }}</h1>
          <p>{{ work.info }}</p>
          <div class="actions">
            <a v-if="work.live" :href="site + work.id + '/'" target="_blank" rel="noopener"
              >{{ active === 'games' ? '开始游戏' : '进入作品' }}<ArrowUpRight
            /></a>
            <a :href="github + '/' + work.id" target="_blank" rel="noopener">项目源码<ArrowUpRight /></a>
          </div>
        </section>
        <section v-else-if="active === 'books'" :key="leaf.title">
          <small>AW / FIELD NOTES · 0{{ index + 1 }}</small>
          <h1>{{ leaf.title }}</h1>
          <strong>{{ leaf.subtitle }}</strong>
          <p>{{ leaf.text }}</p>
          <a :href="github + '/' + leaf.repo" target="_blank" rel="noopener"
            >{{ leaf.repo }}<ArrowUpRight
          /></a>
        </section>
        <section v-else-if="active === 'radio'">
          <small>{{ solved ? 'SPECIAL · 01' : 'FM · ROOM 01' }}</small>
          <h1>88.4 MHz</h1>
          <p><Music2 /> {{ solved ? '夜行特快' : '雨夜慢车' }}</p>
          <div class="frequencies" :class="{ off: !playing }">
            <i v-for="i in 56" :key="i" :style="{ animationDelay: -Math.sin(i) * 2 + 's' }" />
          </div>
          <div class="sound">
            <button :aria-label="playing ? '暂停' : '播放'" @click="toggle">
              <component :is="playing ? Pause : Play" /></button
            ><Volume2 /><input
              type="range"
              min="0"
              max="1"
              step="0.01"
              aria-label="音量"
              v-model.number="volume"
              @input="station.setVolume(+($event.target as HTMLInputElement).value)"
            />
          </div>
        </section>
        <section v-else>
          <small>ROOM 01 · 末班车</small>
          <template v-if="!solved">
            <h1>那段频率</h1>
            <p>盆景下压着一张旧车票。背面写着：<br />「收音机里的三个数字，就是夜行特快的车次。」</p>
            <form @submit.prevent="unlock">
              <input
                required
                maxlength="4"
                inputmode="decimal"
                placeholder="车次"
                v-model="code"
                aria-label="车次"
                @input="wrong = false"
              /><button aria-label="验票"><KeyRound /></button>
            </form>
            <p v-if="wrong" role="alert">车次不对，再看看电台的频率。</p>
          </template>
          <template v-else
            ><h1><Check /> 验票通过</h1>
            <p>夜行特快，01 车厢。窗外的列车已提速，电台为你换上了隐藏曲目。</p></template
          >
        </section>
        <footer v-if="['games', 'projects', 'books'].includes(active)">
          <button aria-label="上一项" @click="step(-1)"><ChevronLeft /></button
          ><span aria-live="polite">0{{ index + 1 }} / 0{{ pages.length }}</span
          ><button aria-label="下一项" @click="step(1)"><ChevronRight /></button>
        </footer>
      </article>
    </dialog>
  </main>
</template>
