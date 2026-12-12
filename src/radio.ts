// A four-bar generative station, mixed with low-pass filtered rain.
export class Station {
  private ctx?: AudioContext
  private gain?: GainNode
  private timer?: number
  private volume = 0.46
  private beat = 0
  private next = 0
  express = false
  setVolume(v: number) {
    this.volume = v
    if (this.ctx) this.gain?.gain.setTargetAtTime(v, this.ctx.currentTime, 0.025)
  }
  private schedule = () => {
    const c = this.ctx!
    if (!this.gain) return
    if (this.next < c.currentTime) this.next = c.currentTime + 0.04
    while (this.next < c.currentTime + 0.45) {
      const bar = Math.floor(this.beat / 8) % 4
      const chord = [
        [45, 52, 60, 64],
        [41, 48, 57, 60],
        [43, 50, 59, 62],
        [40, 47, 55, 62],
      ][bar]
      const i = this.beat % 8
      const tone = (midi: number, v: number, duration: number) => {
        const osc = c.createOscillator(),
          amp = c.createGain()
        osc.type = 'sine'
        osc.frequency.value = 440 * 2 ** ((midi - 69) / 12)
        const t = this.next
        amp.gain.setValueAtTime(0.0001, t)
        amp.gain.linearRampToValueAtTime(v, t + 0.05)
        amp.gain.exponentialRampToValueAtTime(0.0001, t + duration)
        osc.connect(amp).connect(this.gain!)
        osc.start(t)
        osc.stop(t + duration + 0.02)
      }
      if (i === 0) chord.forEach((note, n) => tone(note, n ? 0.048 : 0.119, 3.35))
      if ([0, 3, 5, 6].includes(i))
        tone(chord[[2, 2, 2, 3, 1, 2, 1, 2][i]] + (this.express ? 19 : 12), 0.05, 1.48)
      if (this.express && i % 2 === 0) tone(chord[0] - 12, 0.123, 0.37)
      this.next += this.express ? 0.278 : 0.39
      this.beat++
    }
  }
  async play() {
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext())
      const mix = (this.gain = ctx.createGain())
      mix.gain.value = this.volume
      mix.connect(ctx.destination)
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() - 0.5) * 0.19
      const rain = ctx.createBufferSource()
      rain.buffer = buffer
      rain.loop = true
      const filter = ctx.createBiquadFilter()
      filter.frequency.value = 1170
      rain.connect(filter).connect(mix)
      rain.start()
    }
    await this.ctx.resume()
    this.schedule()
    clearInterval(this.timer)
    this.timer = window.setInterval(this.schedule, 165)
  }
  async pause() {
    clearInterval(this.timer)
    await this.ctx?.suspend()
  }
  close() {
    clearInterval(this.timer)
    void this.ctx?.close()
  }
}
