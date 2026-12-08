<script setup>
import { computed } from 'vue'

const props = defineProps({
  sweetness: { type: Number, default: 3 }, // 1〜5: 甘み（色相・泡の色にも連動）
  dryness: { type: Number, default: 3 },   // 1〜5: キレ（輪郭）
  body: { type: Number, default: 3 },      // 1〜5: 重み（線幅・中心密度）
  aroma: { type: Number, default: 3 },     // 1〜5: 香り（外周装飾）
  fizz: { type: Number, default: 1 },      // 1〜5: ガス感（丸い泡のみ）
  size: { type: [Number, String], default: 160 },
  darkBg: { type: Boolean, default: false },
})

const clamp1to5 = (v) => Math.max(1, Math.min(5, Number(v) || 1))

const s = computed(() => clamp1to5(props.sweetness))
const k = computed(() => clamp1to5(props.dryness))
const w = computed(() => clamp1to5(props.body))
const a = computed(() => clamp1to5(props.aroma))
const f = computed(() => clamp1to5(props.fizz))

// ① 甘み（1〜5）：酒紋＆泡の和色パレット
const palette = computed(() => {
  const map = {
    1: { main: '#1E4E79', light: '#4A89BD', soft: 'rgba(30, 78, 121, 0.16)' }, // 藍色系
    2: { main: '#1B7F7F', light: '#38B2B2', soft: 'rgba(27, 127, 127, 0.16)' }, // 浅葱・青磁系
    3: { main: '#C48312', light: '#E5A92C', soft: 'rgba(196, 131, 18, 0.18)' }, // 山吹色系
    4: { main: '#D1563B', light: '#EC7D64', soft: 'rgba(209, 86, 59, 0.18)' }, // 珊瑚色系
    5: { main: '#C43B56', light: '#E66780', soft: 'rgba(196, 59, 86, 0.18)' }, // 紅梅・桃色系
  }
  return map[s.value]
})

// ③ 重み（1〜5）：線の太さ
const strokeWidth = computed(() => {
  const widths = { 1: 1.8, 2: 2.5, 3: 3.4, 4: 4.4, 5: 5.6 }
  return widths[w.value]
})

// ② キレ（1〜5）：外枠シルエット
const contourPath = computed(() => {
  const cx = 100
  const cy = 100

  if (k.value === 1) {
    return `M ${cx + 54} ${cy} A 54 54 0 1 0 ${cx - 54} ${cy} A 54 54 0 1 0 ${cx + 54} ${cy} Z`
  }

  const lobesMap = { 2: 6, 3: 6, 4: 8, 5: 10 }
  const outerMap = { 2: 56, 3: 59, 4: 63, 5: 67 }
  const innerMap = { 2: 48, 3: 44, 4: 37, 5: 30 }

  const lobes = lobesMap[k.value]
  const outerR = outerMap[k.value]
  const innerR = innerMap[k.value]
  const step = Math.PI / lobes
  let d = ''

  for (let i = 0; i < lobes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const angle = -Math.PI / 2 + i * step
    const x = cx + r * Math.cos(angle)
    const y = cy + r * Math.sin(angle)
    d += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return d + ' Z'
})

// ④ 香り（1〜5）：外周の光芒・ドット
const aromaRays = computed(() => {
  if (a.value <= 1) return []
  const countMap = { 2: 4, 3: 6, 4: 8, 5: 12 }
  const count = countMap[a.value]
  const innerR = 71
  const outerR = 76 + a.value * 3.2
  const list = []

  for (let i = 0; i < count; i++) {
    const rad = (-Math.PI / 2) + (i * 2 * Math.PI) / count
    const x1 = 100 + innerR * Math.cos(rad)
    const y1 = 100 + innerR * Math.sin(rad)
    const x2 = 100 + outerR * Math.cos(rad)
    const y2 = 100 + outerR * Math.sin(rad)
    list.push({ id: i, x1, y1, x2, y2, r: 2.3 + a.value * 0.45 })
  }
  return list
})

// ⑤ ガス感（1〜5）：丸い泡のみ（色トーンを酒紋パレットから選択）
const bubbles = computed(() => {
  if (f.value <= 1) return []
  const main = palette.value.main
  const light = palette.value.light

  const presets = {
    2: [
      { cx: 122, cy: 84, r: 4.8, color: main, stroke: main },
      { cx: 132, cy: 68, r: 3.0, color: light, stroke: main },
      { cx: 76, cy: 118, r: 3.4, color: light, stroke: main },
    ],
    3: [
      { cx: 76, cy: 120, r: 5.5, color: main, stroke: main },
      { cx: 88, cy: 102, r: 3.4, color: light, stroke: main },
      { cx: 120, cy: 96, r: 6.2, color: main, stroke: main },
      { cx: 131, cy: 76, r: 4.0, color: light, stroke: main },
      { cx: 118, cy: 60, r: 2.8, color: light, stroke: main },
    ],
    4: [
      { cx: 70, cy: 126, r: 6.2, color: main, stroke: main },
      { cx: 84, cy: 108, r: 4.2, color: light, stroke: main },
      { cx: 66, cy: 94, r: 3.2, color: light, stroke: main },
      { cx: 118, cy: 118, r: 6.8, color: main, stroke: main },
      { cx: 130, cy: 94, r: 5.2, color: light, stroke: main },
      { cx: 120, cy: 70, r: 4.5, color: main, stroke: main },
      { cx: 134, cy: 54, r: 3.0, color: light, stroke: main },
      { cx: 86, cy: 68, r: 3.6, color: light, stroke: main },
    ],
    5: [
      { cx: 66, cy: 130, r: 7.0, color: main, stroke: main },
      { cx: 82, cy: 112, r: 4.8, color: light, stroke: main },
      { cx: 62, cy: 96, r: 4.0, color: light, stroke: main },
      { cx: 98, cy: 132, r: 5.2, color: light, stroke: main },
      { cx: 118, cy: 122, r: 7.6, color: main, stroke: main },
      { cx: 134, cy: 98, r: 6.0, color: light, stroke: main },
      { cx: 122, cy: 72, r: 5.4, color: main, stroke: main },
      { cx: 138, cy: 54, r: 3.6, color: light, stroke: main },
      { cx: 80, cy: 74, r: 4.6, color: light, stroke: main },
      { cx: 94, cy: 54, r: 3.4, color: light, stroke: main },
    ],
  }
  return presets[f.value] || []
})
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 200 200"
    class="select-none shrink-0"
    role="img"
    aria-label="酒紋（5要素連動家紋）"
  >
    <!-- 背景の薄円（家紋の基準線） -->
    <circle
      cx="100"
      cy="100"
      r="68"
      fill="none"
      :stroke="palette.main"
      stroke-opacity="0.24"
      stroke-width="1.2"
      stroke-dasharray="3 3"
    />

    <!-- ④ 香り：外周の光芒・ドット -->
    <g v-if="a > 1" :stroke="palette.light" :fill="palette.light">
      <template v-for="ray in aromaRays" :key="ray.id">
        <line
          :x1="ray.x1"
          :y1="ray.y1"
          :x2="ray.x2"
          :y2="ray.y2"
          :stroke-width="Math.max(1.3, a * 0.5)"
          stroke-linecap="round"
          opacity="0.9"
        />
        <circle
          v-if="a >= 3"
          :cx="ray.x2"
          :cy="ray.y2"
          :r="ray.r"
          opacity="0.95"
        />
      </template>
    </g>

    <!-- ② キレ × ③ 重み：外枠シルエットと線の太さ -->
    <path
      :d="contourPath"
      :fill="palette.soft"
      :stroke="palette.main"
      :stroke-width="strokeWidth"
      stroke-linejoin="round"
    />

    <!-- ③ 重み：内側の二重リング＆重厚コア -->
    <circle
      cx="100"
      cy="100"
      :r="24 + w * 2"
      fill="none"
      :stroke="palette.light"
      :stroke-width="Math.max(1.3, strokeWidth * 0.52)"
      opacity="0.85"
    />

    <circle
      cx="100"
      cy="100"
      :r="6 + w * 2.8"
      :fill="palette.main"
      :fill-opacity="0.22 + w * 0.16"
      :stroke="palette.main"
      :stroke-width="Math.max(1.4, strokeWidth * 0.6)"
    />

    <!-- ⑤ ガス感：酒紋の色に連動した丸い泡のみ -->
    <g v-if="f > 1">
      <g v-for="(b, idx) in bubbles" :key="`b-${idx}`">
        <circle
          :cx="b.cx"
          :cy="b.cy"
          :r="b.r"
          :fill="b.color"
          :fill-opacity="darkBg ? 0.36 : 0.26"
          :stroke="b.stroke"
          stroke-width="1.6"
        />
        <circle
          :cx="b.cx - b.r * 0.32"
          :cy="b.cy - b.r * 0.32"
          :r="Math.max(1.0, b.r * 0.28)"
          fill="#FFFFFF"
          opacity="0.92"
        />
      </g>
    </g>
  </svg>
</template>