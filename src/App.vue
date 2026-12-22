<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import sakeList from './data/sake_data.json'
import ShumonSvg from './components/ShumonSvg.vue'

const searchQuery = ref('')
const selectedFilter = ref('all')
const selectedPairing = ref('all')
const sortBy = ref('newest')
const brokenImages = ref({})

// ボトムシートの状態: 'none' | 'shumon' | 'pairing' | 'type' | 'guide'
const activeSheet = ref('none')

// スクロール時の3段一括ヘッダー折りたたみ
const isHeaderHidden = ref(false)
let lastScrollY = 0

const handleScroll = () => {
  if (activeSheet.value !== 'none') return
  const currentY = window.scrollY
  if (currentY <= 48) {
    isHeaderHidden.value = false
  } else if (currentY > lastScrollY + 6) {
    isHeaderHidden.value = true
  } else if (currentY < lastScrollY - 6) {
    isHeaderHidden.value = false
  }
  lastScrollY = currentY
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
})
onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})

// 酒紋ジェネレータ状態（各要素のON/OFF＝除外設定も保持）
const genParams = ref({
  sweetness: 4,
  body: 2,
  aroma: 4,
  dryness: 3,
  fizz: 1,
})

const genEnabled = ref({
  sweetness: true,
  body: true,
  aroma: true,
  dryness: true,
  fizz: true,
})

const isShumonSearchActive = ref(false)
const targetShumon = ref(null)
const targetEnabled = ref(null)

const generatorFields = [
  { key: 'sweetness', label: '甘み', short: '甘', sub: 'Sweet', accent: 'accent-rose-500' },
  { key: 'body', label: '重み', short: '重', sub: 'Body', accent: 'accent-amber-500' },
  { key: 'aroma', label: '香り', short: '香', sub: 'Aroma', accent: 'accent-emerald-500' },
  { key: 'dryness', label: 'キレ', short: '切', sub: 'Dry', accent: 'accent-sky-600' },
  { key: 'fizz', label: 'ガス感', short: '泡', sub: 'Fizz', accent: 'accent-cyan-500' },
]

// 連続スライド時の引っかかり防止
const onSliderInput = (key, event) => {
  const raw = Number(event.target.value)
  genParams.value[key] = Math.max(1, Math.min(5, Math.round(raw)))
}

// ざっくり絞り込み（酒紋タイプ）
const filterButtons = [
  { id: 'all', label: `すべて (${sakeList.length})`, dotClass: 'bg-[#6E665A]' },
  { id: 'pink-flower', label: '桃色の花紋（フルーティー・甘口）', dotClass: 'bg-rose-500' },
  { id: 'aqua-fizz', label: '水色の泡雪（フレッシュ・微発泡）', dotClass: 'bg-cyan-500' },
  { id: 'blue-star', label: '藍色の鋭星（超辛口・キレ）', dotClass: 'bg-sky-700' },
  { id: 'gold-body', label: '山吹の重厚紋（濃醇・重め）', dotClass: 'bg-amber-500' },
]

// おつまみカテゴリ（pairingTags または pairing テキストのキーワードに一致）
const pairingCategories = [
  { id: 'all', label: 'すべて', keywords: [] },
  { id: 'seafood', label: '魚介・刺身', keywords: ['刺身', 'カルパッチョ', '白身魚', '寿司', '魚', '貝', 'タコ', 'イカ', 'エビ', '干物', 'しめ鯖', 'ホタテ'] },
  { id: 'meat', label: '肉・焼き鳥', keywords: ['生ハム', 'ローストポーク', '焼き鳥', '照り焼き', '角煮', 'すき焼き', '肉', '鶏', '豚', '牛', '唐揚げ', 'ハム'] },
  { id: 'cheese', label: 'チーズ・洋食', keywords: ['チーズ', 'カプレーゼ', 'グラタン', 'パスタ', 'ピザ', 'クリーム', '洋食', 'オリーブ'] },
  { id: 'fried', label: '揚げ物・天ぷら', keywords: ['天ぷら', '唐揚げ', 'フライ', '串カツ', '揚げ', 'コロッケ'] },
  { id: 'japanese', label: '煮物・和食', keywords: ['煮物', '角煮', '枝豆', 'おでん', '豆腐', '味噌', '和食', 'だし', '焼き魚', '漬物'] },
  { id: 'nuts', label: 'ナッツ・乾き物', keywords: ['ナッツ', 'アーモンド', 'カシュー', 'クルミ', '柿の種', 'あたりめ', 'エイヒレ', '乾き物', 'スモーク', '燻製'] },
  { id: 'spicy', label: '辛味・スパイシー', keywords: ['辛', 'スパイシー', 'スパイス', '麻婆', 'カレー', '唐辛子', 'ラー油', '一味', '七味', 'キムチ', 'チリ', 'ペッパー', 'わさび'] },
  { id: 'sweets', label: 'スイーツ系', keywords: ['スイーツ', 'チョコ', 'チョコレート', 'アイス', 'プリン', 'ケーキ', 'チーズケーキ', 'あんこ', '羊羹', '和菓子', 'クッキー', 'バニラ'] },
]

const parseNo = (noStr) => Number(String(noStr || '').replace(/[^0-9]/g, '')) || 0
const parsePrice = (priceStr) => Number(String(priceStr || '').replace(/[^0-9]/g, '')) || 0

// No.の大きい上位2銘柄を自動で「新着」判定（メンテナンス不要）
const latestNoSet = computed(() => {
  const sortedNos = [...sakeList].map((s) => parseNo(s.no)).sort((a, b) => b - a)
  return new Set(sortedNos.slice(0, 2))
})

const isNewSake = (sake) => latestNoSet.value.has(parseNo(sake.no))

const enabledFieldCount = computed(
  () => generatorFields.filter((f) => genEnabled.value[f.key]).length
)

const matchesPairingCategory = (sake, categoryId) => {
  if (categoryId === 'all') return true
  const cat = pairingCategories.find((c) => c.id === categoryId)
  if (!cat) return true
  if (Array.isArray(sake.pairingTags) && sake.pairingTags.includes(categoryId)) return true
  const text = (sake.pairing || '').toLowerCase()
  return cat.keywords.some((kw) => text.includes(kw.toLowerCase()))
}

const activeFilterLabel = computed(() => {
  if (isShumonSearchActive.value && targetShumon.value && targetEnabled.value) {
    const parts = generatorFields
      .filter((f) => targetEnabled.value[f.key])
      .map((f) => `${f.short}${targetShumon.value[f.key]}`)
    return parts.length > 0 ? `酒紋：${parts.join('・')}` : '酒紋：おまかせ'
  }
  const labels = []
  if (selectedFilter.value !== 'all') {
    const found = filterButtons.find((b) => b.id === selectedFilter.value)
    if (found) labels.push(found.label.split('（')[0])
  }
  if (selectedPairing.value !== 'all') {
    const pFound = pairingCategories.find((c) => c.id === selectedPairing.value)
    if (pFound) labels.push(pFound.label)
  }
  return labels.length > 0 ? labels.join(' / ') : 'すべて'
})

const hasAnyFilter = computed(
  () =>
    isShumonSearchActive.value ||
    selectedFilter.value !== 'all' ||
    selectedPairing.value !== 'all' ||
    Boolean(searchQuery.value.trim())
)

const calcShumonMetrics = (sake, p, enabled) => {
  const activeKeys = generatorFields.map((f) => f.key).filter((k) => enabled[k])
  if (activeKeys.length === 0) return { distance: 0, matchRate: 100 }
  const distance = activeKeys.reduce((sum, key) => sum + Math.abs(sake[key] - p[key]), 0)
  const maxDist = activeKeys.length * 4
  const matchRate = Math.round(((maxDist - distance) / maxDist) * 100)
  return { distance, matchRate }
}

// 通常一覧（絞り込み＋ソート）
const filteredSakes = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  const list = sakeList.filter((sake) => {
    if (selectedFilter.value !== 'all' && sake.tagType !== selectedFilter.value) return false
    if (!matchesPairingCategory(sake, selectedPairing.value)) return false
    if (!q) return true
    const targetText = [sake.name, sake.brewery, sake.badge, sake.quote, sake.pairing]
      .join(' ')
      .toLowerCase()
    return targetText.includes(q)
  })

  return [...list].sort((a, b) => {
    if (sortBy.value === 'price-asc') return parsePrice(a.price) - parsePrice(b.price)
    if (sortBy.value === 'price-desc') return parsePrice(b.price) - parsePrice(a.price)
    if (sortBy.value === 'sweet-desc') return b.sweetness - a.sweetness || parseNo(b.no) - parseNo(a.no)
    if (sortBy.value === 'dry-desc') return b.dryness - a.dryness || parseNo(b.no) - parseNo(a.no)
    return parseNo(b.no) - parseNo(a.no) // デフォルト：新着順（No.降順）
  })
})

const exactMatchSakes = computed(() => {
  if (!isShumonSearchActive.value || !targetShumon.value || !targetEnabled.value) return []
  return sakeList
    .map((sake) => ({ ...sake, ...calcShumonMetrics(sake, targetShumon.value, targetEnabled.value) }))
    .filter((sake) => sake.distance === 0)
    .sort((a, b) => parseNo(b.no) - parseNo(a.no))
})

const similarMatchSakes = computed(() => {
  if (!isShumonSearchActive.value || !targetShumon.value || !targetEnabled.value) return []
  return sakeList
    .map((sake) => ({ ...sake, ...calcShumonMetrics(sake, targetShumon.value, targetEnabled.value) }))
    .filter((sake) => sake.distance > 0)
    .sort((a, b) => a.distance - b.distance || parseNo(b.no) - parseNo(a.no))
    .slice(0, 6)
})

const meters = (sake) => [
  { key: 'sweetness', label: '甘み', sub: 'Sweet', value: sake.sweetness, barColor: 'bg-rose-400' },
  { key: 'body', label: '重み', sub: 'Body', value: sake.body, barColor: 'bg-amber-400' },
  { key: 'aroma', label: '香り', sub: 'Aroma', value: sake.aroma, barColor: 'bg-emerald-400' },
  { key: 'dryness', label: 'キレ', sub: 'Dry', value: sake.dryness, barColor: 'bg-sky-500' },
  { key: 'fizz', label: 'ガス感', sub: 'Fizz', value: sake.fizz, barColor: 'bg-cyan-400' },
]

const hasValidImage = (sake) => Boolean(sake.imageUrl) && !brokenImages.value[sake.id]
const handleImageError = (id) => {
  brokenImages.value[id] = true
}

const selectFilter = (id) => {
  isShumonSearchActive.value = false
  targetShumon.value = null
  targetEnabled.value = null
  selectedFilter.value = id
  activeSheet.value = 'none'
}

const selectPairing = (id) => {
  isShumonSearchActive.value = false
  targetShumon.value = null
  targetEnabled.value = null
  selectedPairing.value = id
  activeSheet.value = 'none'
}

const searchByShumon = () => {
  if (enabledFieldCount.value === 0) return
  targetShumon.value = { ...genParams.value }
  targetEnabled.value = { ...genEnabled.value }
  isShumonSearchActive.value = true
  selectedFilter.value = 'all'
  selectedPairing.value = 'all'
  searchQuery.value = ''
  activeSheet.value = 'none'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const resetFilters = () => {
  searchQuery.value = ''
  selectedFilter.value = 'all'
  selectedPairing.value = 'all'
  isShumonSearchActive.value = false
  targetShumon.value = null
  targetEnabled.value = null
  genEnabled.value = { sweetness: true, body: true, aroma: true, dryness: true, fizz: true }
  activeSheet.value = 'none'
}
</script>

<template>
  <div class="min-h-screen bg-[#F4EFE6] text-[#2C2724] pb-24">
    <!-- 3段一括折りたたみヘッダー（タイトル・検索欄・件数/解除/ソート） -->
    <header
      :class="[
        'sticky top-0 z-30 bg-[#FAF6EE]/95 backdrop-blur border-b border-[#D6CFC2] shadow-[0_2px_10px_rgba(44,39,36,0.06)] transition-transform duration-300 ease-out',
        isHeaderHidden ? '-translate-y-full' : 'translate-y-0'
      ]"
    >
      <div class="max-w-6xl mx-auto px-3.5 sm:px-4 pt-2.5 pb-2.5 space-y-2">
        <!-- 1段目：平面の蛇の目お猪口×狐アイコン＋タイトル＋見分け方 -->
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#FAF6EE] border border-[#D6CFC2] flex items-center justify-center shrink-0">
              <svg class="w-8 h-8 sm:w-9 sm:h-9" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <!-- 蛇の目お猪口（二重丸：フラット） -->
                <circle cx="32" cy="32" r="27" fill="#FAF6EE" stroke="#5C3A21" stroke-width="2.5" />
                <circle cx="32" cy="32" r="22" stroke="#C99A2E" stroke-width="1.8" />
                <!-- 狐の耳（左右対称のフラット面） -->
                <path d="M18 16 L28 24 L17 34 Z" fill="#5C3A21" />
                <path d="M46 16 L36 24 L47 34 Z" fill="#5C3A21" />
                <path d="M20 20 L25 24.5 L19.5 30 Z" fill="#E6BE5C" />
                <path d="M44 20 L39 24.5 L44.5 30 Z" fill="#E6BE5C" />
                <!-- 狐の顔（シンプルな1枚の平面フォルム） -->
                <path d="M17 33 Q32 22 47 33 L32 49 Z" fill="#C99A2E" />
                <!-- 頬の白（生成り）アクセント -->
                <path d="M17 33 L26 39 L32 49 Z" fill="#FAF6EE" />
                <path d="M47 33 L38 39 L32 49 Z" fill="#FAF6EE" />
                <!-- 目と鼻（フラット） -->
                <ellipse cx="25.5" cy="34.5" rx="2.2" ry="1.6" fill="#3D2514" />
                <ellipse cx="38.5" cy="34.5" rx="2.2" ry="1.6" fill="#3D2514" />
                <circle cx="32" cy="46.5" r="2.6" fill="#3D2514" />
              </svg>
            </div>
            <h1 class="text-lg sm:text-2xl font-serif font-bold tracking-tight text-[#2C2724] whitespace-nowrap">
              さけのしん 酒道図鑑
            </h1>
          </div>

          <button
            type="button"
            @click="activeSheet = 'guide'"
            class="text-xs font-bold px-3 py-1.5 rounded-lg border border-[#D6CFC2] bg-white/85 hover:bg-white text-[#2C2724] shrink-0"
          >
            見分け方
          </button>
        </div>

        <!-- 2段目：キーワード検索欄 -->
        <div class="relative">
          <svg class="w-4 h-4 text-[#8C8375] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
          </svg>
          <input
            v-model="searchQuery"
            @input="isShumonSearchActive = false; targetShumon = null; targetEnabled = null"
            type="text"
            placeholder="銘柄名・県名・味わい・おつまみで検索"
            class="w-full rounded-lg border border-[#D6CFC2] bg-white pl-9 pr-14 py-2 text-sm text-[#2C2724] placeholder:text-[#8C8375] focus:outline-none focus:ring-2 focus:ring-[#A6342A]/30"
          />
          <button
            v-if="searchQuery"
            type="button"
            @click="searchQuery = ''"
            class="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[#6E665A] hover:text-[#2C2724]"
          >
            クリア
          </button>
        </div>

        <!-- 3段目：件数・絞り込み解除・ソート -->
        <div class="flex items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-1.5 min-w-0">
            <span v-if="!isShumonSearchActive" class="text-[#5C5346] whitespace-nowrap">
              <strong class="text-[#2C2724]">{{ filteredSakes.length }}銘柄</strong>
            </span>
            <span v-else class="text-[#5C5346] whitespace-nowrap">
              一致<strong class="text-[#2C2724]">{{ exactMatchSakes.length }}</strong>／類似<strong class="text-[#2C2724]">{{ similarMatchSakes.length }}</strong>
            </span>
            <span class="text-[11px] text-[#6E665A] truncate max-w-[115px] sm:max-w-[220px]">
              ({{ activeFilterLabel }})
            </span>
            <button
              v-if="hasAnyFilter"
              type="button"
              @click="resetFilters"
              class="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded bg-[#A6342A] text-white"
            >
              解除 ×
            </button>
          </div>

          <select
            v-model="sortBy"
            class="rounded border border-[#D6CFC2] bg-white px-2 py-1 text-[11px] font-medium text-[#2C2724] shrink-0 focus:outline-none focus:ring-1 focus:ring-[#A6342A]/40"
            aria-label="並び順を変更"
          >
            <option value="newest">新着順（配信順）</option>
            <option value="price-asc">価格が安い順</option>
            <option value="price-desc">価格が高い順</option>
            <option value="sweet-desc">甘い順</option>
            <option value="dry-desc">キレが強い順</option>
          </select>
        </div>
      </div>
    </header>

    <!-- メインコンテンツ -->
    <main class="max-w-6xl mx-auto px-3.5 sm:px-4 mt-3 sm:mt-4">
      <!-- 酒紋検索モードの結果表示 -->
      <template v-if="isShumonSearchActive && targetShumon && targetEnabled">
        <div class="mb-4 bg-white border border-[#D6CFC2] rounded-xl p-3.5 flex items-center gap-3.5 shadow-sm">
          <div class="w-20 h-20 bg-washi-grid border border-[#D6CFC2] rounded-lg flex items-center justify-center shrink-0">
            <ShumonSvg
              :sweetness="targetShumon.sweetness"
              :dryness="targetShumon.dryness"
              :body="targetShumon.body"
              :aroma="targetShumon.aroma"
              :fizz="targetShumon.fizz"
              :size="68"
              :dark-bg="false"
            />
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-xs font-serif font-bold text-[#2C2724]">この条件で検索中</p>
            <p class="text-[11px] text-[#6E665A] mt-0.5 leading-relaxed">
              <template v-for="(f, idx) in generatorFields" :key="f.key">
                <span :class="targetEnabled[f.key] ? 'text-[#2C2724] font-medium' : 'text-[#A09788]'">
                  {{ f.label }} {{ targetEnabled[f.key] ? targetShumon[f.key] : '不問' }}
                </span>
                <span v-if="idx < generatorFields.length - 1"> ・ </span>
              </template>
            </p>
            <button
              type="button"
              @click="activeSheet = 'shumon'"
              class="mt-2 text-[11px] font-bold px-2.5 py-1 rounded bg-[#F4EFE6] hover:bg-[#EAE2D3] text-[#2C2724] border border-[#D6CFC2]"
            >
              条件を調整する
            </button>
          </div>
        </div>

        <!-- 指定条件に一致 -->
        <section class="mb-6">
          <h2 class="text-sm sm:text-base font-serif font-bold text-[#2C2724] mb-2.5 flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-[#A6342A]" />
            指定条件に一致（{{ exactMatchSakes.length }}件）
          </h2>
          <div v-if="exactMatchSakes.length === 0" class="bg-white border border-dashed border-[#D6CFC2] rounded-xl p-5 text-center text-xs sm:text-sm text-[#6E665A]">
            指定した条件すべてに一致する銘柄はまだありません。<br />
            すぐ下の「似ている酒紋のおすすめ」もあわせてご覧ください。
          </div>
          <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <article
              v-for="sake in exactMatchSakes"
              :key="`ex-${sake.id}`"
              class="bg-white border-2 border-[#A6342A] rounded-xl p-4 sm:p-6 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div class="flex items-center justify-between gap-2 mb-2.5">
                  <div class="flex items-center gap-1.5 min-w-0">
                    <span class="text-xs font-bold px-2.5 py-0.5 rounded bg-[#A6342A] text-white shrink-0">一致度 100%</span>
                    <span v-if="isNewSake(sake)" class="text-[11px] font-bold px-2 py-0.5 rounded border border-[#A6342A] text-[#A6342A] bg-[#FDF6F5] shrink-0">新着</span>
                  </div>
                  <span class="text-xs font-mono text-[#8C8375] shrink-0">{{ sake.no }}</span>
                </div>

                <h3 class="text-lg sm:text-xl font-serif font-bold text-[#2C2724] leading-snug">{{ sake.name }}</h3>
                <p class="text-xs sm:text-sm text-[#6E665A] mt-0.5">{{ sake.brewery }} ・ {{ sake.price }}</p>

                <div class="mt-3.5 grid grid-cols-2 gap-2.5 sm:gap-3.5 items-stretch">
                  <div class="h-40 sm:h-44 bg-washi-grid border border-[#D6CFC2] rounded-lg flex items-center justify-center p-1.5 shadow-inner">
                    <ShumonSvg :sweetness="sake.sweetness" :dryness="sake.dryness" :body="sake.body" :aroma="sake.aroma" :fizz="sake.fizz" :size="136" :dark-bg="false" />
                  </div>
                  <div class="h-40 sm:h-44 bg-[#FAF6EE] border border-[#E6DFD3] rounded-lg flex items-center justify-center overflow-hidden p-2 shadow-[inset_0_0_0_1px_rgba(214,207,194,0.35)]">
                    <img v-if="hasValidImage(sake)" :src="sake.imageUrl" :alt="`${sake.name} のボトル画像`" @error="handleImageError(sake.id)" class="max-h-full max-w-full object-contain" />
                    <span v-else class="text-[11px] text-[#8C8375]">ボトル画像準備中</span>
                  </div>
                </div>

                <div class="mt-3.5 bg-[#FAF6EE] border-l-4 border-[#C99A2E] px-3 py-2 rounded-r text-xs sm:text-sm text-[#2C2724] font-medium leading-relaxed text-left">
                  「{{ sake.quote }}」
                </div>

                <div class="mt-3.5 space-y-2">
                  <div v-for="m in meters(sake)" :key="m.key" class="grid grid-cols-[78px_1fr_20px] sm:grid-cols-[88px_1fr_24px] items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                    <div class="flex items-baseline justify-between pr-0.5">
                      <span class="font-bold text-[#2C2724]">{{ m.label }}</span>
                      <span class="text-[10px] sm:text-[11px] text-[#8C8375]">{{ m.sub }}</span>
                    </div>
                    <div class="grid grid-cols-5 gap-1 sm:gap-1.5">
                      <span v-for="n in 5" :key="n" :class="['h-2.5 rounded-full', n <= m.value ? m.barColor : 'bg-[#EFEAE0]']" />
                    </div>
                    <span class="text-right font-mono font-bold text-[#2C2724]">{{ m.value }}</span>
                  </div>
                </div>

                <div class="mt-3.5 pt-3 border-t border-[#E6DFD3] flex items-start gap-2 text-xs sm:text-sm">
                  <span class="text-[11px] sm:text-xs font-bold text-[#2C2724] bg-[#F4EFE6] border border-[#D6CFC2] px-2 py-0.5 rounded shrink-0 mt-0.5">
                    相性おつまみ
                  </span>
                  <span class="text-[#2C2724] font-medium leading-relaxed break-words min-w-0 flex-1">
                    {{ sake.pairing }}
                  </span>
                </div>
              </div>

              <div class="mt-4 grid grid-cols-2 gap-2.5">
                <a :href="sake.rakutenUrl" target="_blank" rel="noopener noreferrer sponsored" class="text-center py-2.5 px-2.5 rounded-lg bg-[#BF0000] hover:bg-[#a30000] text-white text-xs sm:text-sm font-bold transition">楽天市場で探す &gt;</a>
                <a :href="sake.amazonUrl" target="_blank" rel="noopener noreferrer sponsored" class="text-center py-2.5 px-2.5 rounded-lg bg-[#FF9900] hover:bg-[#e68a00] text-stone-950 text-xs sm:text-sm font-bold transition">Amazonで探す &gt;</a>
              </div>
            </article>
          </div>
        </section>

        <!-- 似ている酒紋のおすすめ -->
        <section>
          <h2 class="text-sm sm:text-base font-serif font-bold text-[#2C2724] mb-2.5 flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-[#C99A2E]" />
            似ている酒紋のおすすめ（近い順）
          </h2>
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <article
              v-for="sake in similarMatchSakes"
              :key="`sim-${sake.id}`"
              class="bg-white border border-[#D6CFC2] rounded-xl p-4 sm:p-6 shadow-[0_2px_10px_rgba(44,39,36,0.04)] flex flex-col justify-between"
            >
              <div>
                <div class="flex items-center justify-between gap-2 mb-2.5">
                  <div class="flex items-center gap-1.5 min-w-0">
                    <span class="text-[11px] font-bold px-2 py-0.5 rounded bg-[#F4EFE6] text-[#2C2724] border border-[#D6CFC2] shrink-0">
                      一致度 {{ sake.matchRate }}%（差 {{ sake.distance }}）
                    </span>
                    <span v-if="isNewSake(sake)" class="text-[11px] font-bold px-2 py-0.5 rounded bg-[#A6342A] text-white shrink-0">新着</span>
                  </div>
                  <span class="text-xs font-mono text-[#8C8375] shrink-0">{{ sake.no }}</span>
                </div>

                <h3 class="text-lg sm:text-xl font-serif font-bold text-[#2C2724] leading-snug">{{ sake.name }}</h3>
                <p class="text-xs sm:text-sm text-[#6E665A] mt-0.5">{{ sake.brewery }} ・ {{ sake.price }}</p>

                <div class="mt-3.5 grid grid-cols-2 gap-2.5 sm:gap-3.5 items-stretch">
                  <div class="h-40 sm:h-44 bg-washi-grid border border-[#D6CFC2] rounded-lg flex items-center justify-center p-1.5 shadow-inner">
                    <ShumonSvg :sweetness="sake.sweetness" :dryness="sake.dryness" :body="sake.body" :aroma="sake.aroma" :fizz="sake.fizz" :size="136" :dark-bg="false" />
                  </div>
                  <div class="h-40 sm:h-44 bg-[#FAF6EE] border border-[#E6DFD3] rounded-lg flex items-center justify-center overflow-hidden p-2 shadow-[inset_0_0_0_1px_rgba(214,207,194,0.35)]">
                    <img v-if="hasValidImage(sake)" :src="sake.imageUrl" :alt="`${sake.name} のボトル画像`" @error="handleImageError(sake.id)" class="max-h-full max-w-full object-contain" />
                    <span v-else class="text-[11px] text-[#8C8375]">ボトル画像準備中</span>
                  </div>
                </div>

                <div class="mt-3.5 bg-[#FAF6EE] border-l-4 border-[#C99A2E] px-3 py-2 rounded-r text-xs sm:text-sm text-[#2C2724] font-medium leading-relaxed text-left">
                  「{{ sake.quote }}」
                </div>

                <div class="mt-3.5 space-y-2">
                  <div v-for="m in meters(sake)" :key="m.key" class="grid grid-cols-[78px_1fr_20px] sm:grid-cols-[88px_1fr_24px] items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                    <div class="flex items-baseline justify-between pr-0.5">
                      <span class="font-bold text-[#2C2724]">{{ m.label }}</span>
                      <span class="text-[10px] sm:text-[11px] text-[#8C8375]">{{ m.sub }}</span>
                    </div>
                    <div class="grid grid-cols-5 gap-1 sm:gap-1.5">
                      <span v-for="n in 5" :key="n" :class="['h-2.5 rounded-full', n <= m.value ? m.barColor : 'bg-[#EFEAE0]']" />
                    </div>
                    <span class="text-right font-mono font-bold text-[#2C2724]">{{ m.value }}</span>
                  </div>
                </div>

                <div class="mt-3.5 pt-3 border-t border-[#E6DFD3] flex items-start gap-2 text-xs sm:text-sm">
                  <span class="text-[11px] sm:text-xs font-bold text-[#2C2724] bg-[#F4EFE6] border border-[#D6CFC2] px-2 py-0.5 rounded shrink-0 mt-0.5">
                    相性おつまみ
                  </span>
                  <span class="text-[#2C2724] font-medium leading-relaxed break-words min-w-0 flex-1">
                    {{ sake.pairing }}
                  </span>
                </div>
              </div>

              <div class="mt-4 grid grid-cols-2 gap-2.5">
                <a :href="sake.rakutenUrl" target="_blank" rel="noopener noreferrer sponsored" class="text-center py-2.5 px-2.5 rounded-lg bg-[#BF0000] hover:bg-[#a30000] text-white text-xs sm:text-sm font-bold transition">楽天市場で探す &gt;</a>
                <a :href="sake.amazonUrl" target="_blank" rel="noopener noreferrer sponsored" class="text-center py-2.5 px-2.5 rounded-lg bg-[#FF9900] hover:bg-[#e68a00] text-stone-950 text-xs sm:text-sm font-bold transition">Amazonで探す &gt;</a>
              </div>
            </article>
          </div>
        </section>
      </template>

      <!-- 通常モード：該当なし -->
      <div
        v-else-if="filteredSakes.length === 0"
        class="bg-white border border-[#D6CFC2] rounded-xl p-10 text-center"
      >
        <p class="text-base font-medium text-[#2C2724]">条件に一致する銘柄が見つかりませんでした。</p>
        <button
          type="button"
          @click="resetFilters"
          class="mt-4 px-5 py-2 rounded-lg bg-[#2C2724] text-white text-sm font-medium"
        >
          条件をリセット
        </button>
      </div>

      <!-- 通常モード：カード一覧 -->
      <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <article
          v-for="sake in filteredSakes"
          :key="sake.id"
          class="bg-white border border-[#D6CFC2] rounded-xl p-4 sm:p-6 shadow-[0_2px_10px_rgba(44,39,36,0.04)] flex flex-col justify-between"
        >
          <div>
            <div class="flex items-center justify-between gap-2 mb-2.5">
              <div class="flex items-center gap-1.5 min-w-0">
                <span v-if="isNewSake(sake)" class="text-[11px] font-bold px-2 py-0.5 rounded bg-[#A6342A] text-white shrink-0">
                  新着
                </span>
                <span class="text-xs sm:text-sm font-semibold px-2.5 py-0.5 rounded bg-[#F4EFE6] text-[#2C2724] border border-[#D6CFC2] truncate">
                  {{ sake.badge }}
                </span>
              </div>
              <span class="text-xs font-mono text-[#8C8375] shrink-0">{{ sake.no }}</span>
            </div>

            <h2 class="text-lg sm:text-xl font-serif font-bold text-[#2C2724] leading-snug">
              {{ sake.name }}
            </h2>
            <p class="text-xs sm:text-sm text-[#6E665A] mt-0.5">
              {{ sake.brewery }} ・ {{ sake.price }}
            </p>

            <div class="mt-3.5 grid grid-cols-2 gap-2.5 sm:gap-3.5 items-stretch">
              <div class="h-40 sm:h-44 bg-washi-grid border border-[#D6CFC2] rounded-lg flex items-center justify-center p-1.5 shadow-inner">
                <ShumonSvg
                  :sweetness="sake.sweetness"
                  :dryness="sake.dryness"
                  :body="sake.body"
                  :aroma="sake.aroma"
                  :fizz="sake.fizz"
                  :size="136"
                  :dark-bg="false"
                />
              </div>

              <div class="h-40 sm:h-44 bg-[#FAF6EE] border border-[#E6DFD3] rounded-lg flex flex-col items-center justify-center overflow-hidden p-2 shadow-[inset_0_0_0_1px_rgba(214,207,194,0.35)]">
                <img
                  v-if="hasValidImage(sake)"
                  :src="sake.imageUrl"
                  :alt="`${sake.name} のボトル画像`"
                  @error="handleImageError(sake.id)"
                  class="max-h-full max-w-full object-contain"
                />
                <div v-else class="flex flex-col items-center justify-center text-[#8C8375] select-none">
                  <svg class="w-9 h-18 text-[#CFC6B8]" viewBox="0 0 32 64" fill="currentColor" aria-hidden="true">
                    <rect x="13" y="2" width="6" height="8" rx="1" />
                    <path d="M13 10 L19 10 L24 18 L24 59 C24 61 22.5 62 20.5 62 L11.5 62 C9.5 62 8 61 8 59 L8 18 Z" />
                  </svg>
                  <span class="mt-1 text-[11px]">ボトル画像準備中</span>
                </div>
              </div>
            </div>

            <div class="mt-3.5 bg-[#FAF6EE] border-l-4 border-[#C99A2E] px-3 py-2 rounded-r text-xs sm:text-sm text-[#2C2724] font-medium leading-relaxed text-left">
              「{{ sake.quote }}」
            </div>

            <div class="mt-3.5 space-y-2">
              <div
                v-for="m in meters(sake)"
                :key="m.key"
                class="grid grid-cols-[78px_1fr_20px] sm:grid-cols-[88px_1fr_24px] items-center gap-2 sm:gap-3 text-xs sm:text-sm"
              >
                <div class="flex items-baseline justify-between pr-0.5">
                  <span class="font-bold text-[#2C2724]">{{ m.label }}</span>
                  <span class="text-[10px] sm:text-[11px] text-[#8C8375]">{{ m.sub }}</span>
                </div>
                <div class="grid grid-cols-5 gap-1 sm:gap-1.5">
                  <span
                    v-for="n in 5"
                    :key="n"
                    :class="['h-2.5 rounded-full transition-colors', n <= m.value ? m.barColor : 'bg-[#EFEAE0]']"
                  />
                </div>
                <span class="text-right font-mono font-bold text-[#2C2724]">{{ m.value }}</span>
              </div>
            </div>

            <div class="mt-3.5 pt-3 border-t border-[#E6DFD3] flex items-start gap-2 text-xs sm:text-sm">
              <span class="text-[11px] sm:text-xs font-bold text-[#2C2724] bg-[#F4EFE6] border border-[#D6CFC2] px-2 py-0.5 rounded shrink-0 mt-0.5">
                相性おつまみ
              </span>
              <span class="text-[#2C2724] font-medium leading-relaxed break-words min-w-0 flex-1">
                {{ sake.pairing }}
              </span>
            </div>
          </div>

          <div class="mt-4 grid grid-cols-2 gap-2.5">
            <a
              :href="sake.rakutenUrl"
              target="_blank"
              rel="noopener noreferrer sponsored"
              class="text-center py-2.5 px-2.5 rounded-lg bg-[#BF0000] hover:bg-[#a30000] text-white text-xs sm:text-sm font-bold transition shadow-sm"
            >
              楽天市場で探す &gt;
            </a>
            <a
              :href="sake.amazonUrl"
              target="_blank"
              rel="noopener noreferrer sponsored"
              class="text-center py-2.5 px-2.5 rounded-lg bg-[#FF9900] hover:bg-[#e68a00] text-stone-950 text-xs sm:text-sm font-bold transition shadow-sm"
            >
              Amazonで探す &gt;
            </a>
          </div>
        </article>
      </div>
    </main>

    <!-- ボトムシート（酒紋検索・おつまみ逆引き・タイプ絞り込み・見分け方） -->
    <div v-if="activeSheet !== 'none'" class="fixed inset-0 z-50 flex items-end justify-center">
      <div class="fixed inset-0 bg-[#2C2724]/45 backdrop-blur-[1px]" @click="activeSheet = 'none'" />
      <div class="relative z-10 w-full max-w-xl max-h-[85vh] bg-[#FAF6EE] border-t border-[#D6CFC2] rounded-t-2xl shadow-2xl flex flex-col overflow-hidden">
        <div class="px-4 py-3.5 border-b border-[#D6CFC2] bg-white flex items-center justify-between">
          <h2 class="text-base font-serif font-bold text-[#2C2724]">
            <template v-if="activeSheet === 'shumon'">酒紋ジェネレータ検索</template>
            <template v-else-if="activeSheet === 'pairing'">おつまみから逆引き</template>
            <template v-else-if="activeSheet === 'type'">酒紋タイプで絞り込み</template>
            <template v-else>さけのしん流・味わいの見分け方</template>
          </h2>
          <button
            type="button"
            @click="activeSheet = 'none'"
            class="px-2.5 py-1 rounded text-xs font-bold text-[#6E665A] hover:bg-[#F4EFE6]"
          >
            閉じる
          </button>
        </div>

        <div class="p-4 overflow-y-auto space-y-4">
          <!-- 1. 酒紋検索 -->
          <template v-if="activeSheet === 'shumon'">
            <p class="text-xs text-[#6E665A]">チェックを外した項目は「なんでもいい（検索対象外）」になります。</p>
            <div class="h-36 bg-washi-grid border border-[#D6CFC2] rounded-xl flex items-center justify-center shadow-inner">
              <ShumonSvg
                :sweetness="genParams.sweetness"
                :dryness="genParams.dryness"
                :body="genParams.body"
                :aroma="genParams.aroma"
                :fizz="genParams.fizz"
                :size="124"
                :dark-bg="false"
              />
            </div>
            <div class="space-y-3">
              <div
                v-for="field in generatorFields"
                :key="field.key"
                :class="['grid grid-cols-[90px_1fr_24px] items-center gap-2.5 text-xs', genEnabled[field.key] ? 'opacity-100' : 'opacity-45']"
              >
                <label class="flex items-center gap-1.5 cursor-pointer select-none">
                  <input v-model="genEnabled[field.key]" type="checkbox" class="w-4 h-4 accent-[#A6342A]" />
                  <span class="font-bold text-[#2C2724]">{{ field.label }}</span>
                </label>
                <input
                  :value="genParams[field.key]"
                  :disabled="!genEnabled[field.key]"
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  @input="onSliderInput(field.key, $event)"
                  :class="['w-full h-2.5 rounded-lg cursor-pointer touch-none', field.accent]"
                />
                <span class="text-right font-mono font-bold text-[#2C2724]">
                  {{ genEnabled[field.key] ? genParams[field.key] : '—' }}
                </span>
              </div>
            </div>
            <button
              type="button"
              :disabled="enabledFieldCount === 0"
              @click="searchByShumon"
              class="w-full py-3 rounded-lg bg-[#2C2724] hover:bg-[#1f1b19] disabled:bg-[#CFC6B8] text-white text-sm font-bold transition"
            >
              {{ enabledFieldCount === 0 ? '1つ以上チェックしてください' : 'この条件で銘柄を検索する' }}
            </button>
          </template>

          <!-- 2. おつまみ逆引き -->
          <template v-else-if="activeSheet === 'pairing'">
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                v-for="cat in pairingCategories"
                :key="cat.id"
                type="button"
                @click="selectPairing(cat.id)"
                :class="[
                  'py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold border transition',
                  selectedPairing === cat.id
                    ? 'bg-[#2C2724] text-white border-[#2C2724]'
                    : 'bg-white text-[#2C2724] border-[#D6CFC2] hover:bg-[#F4EFE6]'
                ]"
              >
                {{ cat.label }}
              </button>
            </div>
          </template>

          <!-- 3. タイプ別絞り込み -->
          <template v-else-if="activeSheet === 'type'">
            <div class="flex flex-col gap-2">
              <button
                v-for="btn in filterButtons"
                :key="btn.id"
                type="button"
                @click="selectFilter(btn.id)"
                :class="[
                  'flex items-center gap-2.5 px-3.5 py-3 rounded-lg text-xs sm:text-sm font-bold border text-left transition',
                  selectedFilter === btn.id
                    ? 'bg-[#2C2724] text-white border-[#2C2724]'
                    : 'bg-white text-[#2C2724] border-[#D6CFC2] hover:bg-[#F4EFE6]'
                ]"
              >
                <span :class="['w-2.5 h-2.5 rounded-full shrink-0', btn.dotClass]" />
                <span>{{ btn.label }}</span>
              </button>
            </div>
          </template>

          <!-- 4. 見分け方 -->
          <template v-else>
            <div class="space-y-2 text-xs sm:text-sm">
              <div class="bg-white border border-[#D6CFC2] rounded-lg px-3.5 py-2.5"><span class="font-bold text-rose-600">● 桃・紅梅</span>：甘口フルーティー</div>
              <div class="bg-white border border-[#D6CFC2] rounded-lg px-3.5 py-2.5"><span class="font-bold text-cyan-600">● 泡雪リング</span>：ガス感・微発泡</div>
              <div class="bg-white border border-[#D6CFC2] rounded-lg px-3.5 py-2.5"><span class="font-bold text-sky-700">● 藍・鋭角</span>：超辛口・キレ</div>
              <div class="bg-white border border-[#D6CFC2] rounded-lg px-3.5 py-2.5"><span class="font-bold text-amber-600">● 山吹・太線</span>：濃醇・重め</div>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- 下部3分岐ボトムナビゲーション -->
    <nav class="fixed bottom-0 inset-x-0 z-30 bg-[#FAF6EE]/95 backdrop-blur border-t border-[#D6CFC2]">
      <div class="max-w-xl mx-auto grid grid-cols-3">
        <button
          type="button"
          @click="activeSheet = activeSheet === 'shumon' ? 'none' : 'shumon'"
          :class="[
            'py-2.5 text-xs font-bold flex flex-col items-center gap-0.5 transition',
            isShumonSearchActive || activeSheet === 'shumon' ? 'text-[#A6342A] bg-[#F4EFE6]' : 'text-[#5C5346]'
          ]"
        >
          <span>酒紋検索</span>
          <span class="text-[10px] font-normal">5要素・除外可</span>
        </button>
        <button
          type="button"
          @click="activeSheet = activeSheet === 'pairing' ? 'none' : 'pairing'"
          :class="[
            'py-2.5 text-xs font-bold flex flex-col items-center gap-0.5 transition',
            selectedPairing !== 'all' || activeSheet === 'pairing' ? 'text-[#A6342A] bg-[#F4EFE6]' : 'text-[#5C5346]'
          ]"
        >
          <span>おつまみ逆引き</span>
          <span class="text-[10px] font-normal">9カテゴリ</span>
        </button>
        <button
          type="button"
          @click="activeSheet = activeSheet === 'type' ? 'none' : 'type'"
          :class="[
            'py-2.5 text-xs font-bold flex flex-col items-center gap-0.5 transition',
            selectedFilter !== 'all' || activeSheet === 'type' ? 'text-[#A6342A] bg-[#F4EFE6]' : 'text-[#5C5346]'
          ]"
        >
          <span>タイプ絞り込み</span>
          <span class="text-[10px] font-normal">ざっくり検索</span>
        </button>
      </div>
    </nav>
  </div>
</template>