<script setup>
import { ref, computed } from 'vue'
import sakeList from './data/sake_data.json'
import ShumonSvg from './components/ShumonSvg.vue'

const searchQuery = ref('')
const selectedFilter = ref('all')
const brokenImages = ref({})

const filterButtons = [
  { id: 'all', label: `すべて (${sakeList.length})`, dotClass: 'bg-stone-500' },
  { id: 'pink-flower', label: '桃色の花紋（フルーティー・甘口）', dotClass: 'bg-rose-500' },
  { id: 'aqua-fizz', label: '水色の泡雪（フレッシュ・微発泡）', dotClass: 'bg-cyan-500' },
  { id: 'blue-star', label: '藍色の鋭星（超辛口・キレ）', dotClass: 'bg-sky-700' },
  { id: 'gold-body', label: '山吹の重厚紋（濃醇・重め）', dotClass: 'bg-amber-500' },
]

const filteredSakes = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()

  return sakeList.filter((sake) => {
    const matchesFilter =
      selectedFilter.value === 'all' || sake.tagType === selectedFilter.value

    if (!matchesFilter) return false
    if (!q) return true

    const targetText = [
      sake.name,
      sake.brewery,
      sake.badge,
      sake.quote,
      sake.pairing,
    ]
      .join(' ')
      .toLowerCase()

    return targetText.includes(q)
  })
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
</script>

<template>
  <div class="min-h-screen bg-[#F7F6F2] text-stone-800 pb-16">
    <!-- トップバー -->
    <header class="bg-white border-b border-stone-200/90">
      <div class="max-w-6xl mx-auto px-4 py-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3.5">
            <div class="w-12 h-12 rounded-full bg-stone-900 text-amber-300 flex items-center justify-center font-bold text-xl shadow-sm">
              狐
            </div>
            <div>
              <div class="flex items-center gap-2.5">
                <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
                  さけのしん 酒道図鑑
                </h1>
                <span class="text-xs font-semibold tracking-wider uppercase px-2.5 py-0.5 rounded bg-stone-100 text-stone-600 border border-stone-200">
                  SAKE CREST
                </span>
              </div>
              <p class="text-sm sm:text-base text-stone-600 mt-1">
                動画で見た「酒紋（色と形・泡雪）」から同じ1本がすぐ見つかる
              </p>
            </div>
          </div>
        </div>

        <!-- 「色の見方」ガイドバー -->
        <div class="mt-5 bg-[#FAF8F5] border border-stone-200/80 rounded-2xl p-4">
          <div class="flex flex-wrap items-center gap-2.5 mb-3">
            <span class="text-xs sm:text-sm font-bold px-3 py-1 rounded-full bg-rose-100 text-rose-700">
              さけのしん流・味わいの見分け方
            </span>
            <p class="text-sm sm:text-base font-semibold text-stone-800">
              「色」で味の方向性、「形・泡」で飲み口がひと目でわかる
            </p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs sm:text-sm">
            <div class="bg-white border border-stone-200/80 rounded-xl px-3.5 py-2.5">
              <span class="font-bold text-rose-600">● 桃・紅梅</span>：甘口フルーティー
            </div>
            <div class="bg-white border border-stone-200/80 rounded-xl px-3.5 py-2.5">
              <span class="font-bold text-cyan-600">● 泡雪リング</span>：ガス感・微発泡
            </div>
            <div class="bg-white border border-stone-200/80 rounded-xl px-3.5 py-2.5">
              <span class="font-bold text-sky-700">● 藍・鋭角</span>：超辛口・キレ
            </div>
            <div class="bg-white border border-stone-200/80 rounded-xl px-3.5 py-2.5">
              <span class="font-bold text-amber-600">● 山吹・太線</span>：濃醇・重め
            </div>
          </div>
        </div>

        <!-- 検索窓 -->
        <div class="mt-4">
          <div class="relative">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="銘柄名・都道府県・味わい・おつまみ（例：作、奈良、微発泡、カルパッチョ）で検索"
              class="w-full rounded-xl border border-stone-200 bg-white px-4 py-3.5 text-sm sm:text-base text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-amber-400"
            />
            <button
              v-if="searchQuery"
              type="button"
              @click="searchQuery = ''"
              class="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-stone-400 hover:text-stone-700"
            >
              クリア
            </button>
          </div>
        </div>

        <!-- フィルターボタン群 -->
        <div class="mt-4 flex flex-wrap gap-2">
          <button
            v-for="btn in filterButtons"
            :key="btn.id"
            type="button"
            @click="selectedFilter = btn.id"
            :class="[
              'inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium border transition',
              selectedFilter === btn.id
                ? 'bg-stone-900 text-white border-stone-900 shadow-sm'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            ]"
          >
            <span :class="['w-2.5 h-2.5 rounded-full', btn.dotClass]" />
            <span>{{ btn.label }}</span>
          </button>
        </div>
      </div>
    </header>

    <!-- メインコンテンツ -->
    <main class="max-w-6xl mx-auto px-4 mt-6">
      <div class="flex items-center justify-between text-xs sm:text-sm text-stone-500 mb-4">
        <span>
          <strong class="text-stone-800">{{ filteredSakes.length }}銘柄</strong>を表示中（全 {{ sakeList.length }} 銘柄）
        </span>
        <span>※価格は目安です</span>
      </div>

      <!-- 該当なし -->
      <div
        v-if="filteredSakes.length === 0"
        class="bg-white border border-stone-200 rounded-2xl p-10 text-center"
      >
        <p class="text-base font-medium text-stone-700">条件に一致する銘柄が見つかりませんでした。</p>
        <button
          type="button"
          @click="searchQuery = ''; selectedFilter = 'all'"
          class="mt-4 px-5 py-2 rounded-lg bg-stone-900 text-white text-sm font-medium"
        >
          条件をリセット
        </button>
      </div>

      <!-- 2カラムカード一覧 -->
      <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <article
          v-for="sake in filteredSakes"
          :key="sake.id"
          class="bg-white border border-stone-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.06)] transition flex flex-col justify-between"
        >
          <div>
            <!-- カード上部：バッジ＋No. -->
            <div class="flex items-center justify-between gap-2 mb-3">
              <span class="text-xs sm:text-sm font-semibold px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200/70 truncate">
                {{ sake.badge }}
              </span>
              <span class="text-xs sm:text-sm font-mono text-stone-400 shrink-0">{{ sake.no }}</span>
            </div>

            <!-- 銘柄名＆蔵元・価格 -->
            <h2 class="text-xl font-bold text-stone-900 leading-snug">
              {{ sake.name }}
            </h2>
            <p class="text-xs sm:text-sm text-stone-500 mt-1">
              {{ sake.brewery }} ・ {{ sake.price }}
            </p>

            <!-- 主役エリア：特大の酒紋（左）＋ ボトル画像（右） -->
            <div class="mt-4 grid grid-cols-2 gap-3.5 items-stretch">
              <!-- 酒紋（格子状の和紙風背景） -->
              <div class="h-44 bg-washi-grid border border-stone-300/80 rounded-xl flex items-center justify-center p-2 shadow-inner">
                <ShumonSvg
                  :sweetness="sake.sweetness"
                  :dryness="sake.dryness"
                  :body="sake.body"
                  :aroma="sake.aroma"
                  :fizz="sake.fizz"
                  :size="148"
                  :dark-bg="false"
                />
              </div>

              <!-- ボトル画像 -->
              <div class="h-44 bg-[#FAF8F5] border border-stone-200/90 rounded-xl flex flex-col items-center justify-center overflow-hidden p-2.5">
                <img
                  v-if="hasValidImage(sake)"
                  :src="sake.imageUrl"
                  :alt="`${sake.name} のボトル画像`"
                  @error="handleImageError(sake.id)"
                  class="max-h-full max-w-full object-contain"
                />
                <div
                  v-else
                  class="flex flex-col items-center justify-center text-stone-400 select-none"
                >
                  <svg class="w-10 h-20 text-stone-300" viewBox="0 0 32 64" fill="currentColor" aria-hidden="true">
                    <rect x="13" y="2" width="6" height="8" rx="1" />
                    <path d="M13 10 L19 10 L24 18 L24 59 C24 61 22.5 62 20.5 62 L11.5 62 C9.5 62 8 61 8 59 L8 18 Z" />
                  </svg>
                  <span class="mt-1.5 text-xs text-stone-400">ボトル画像準備中</span>
                </div>
              </div>
            </div>

            <!-- 一言コメント -->
            <div class="mt-4 bg-[#FAF8F5] border-l-4 border-amber-400 px-3.5 py-2.5 rounded-r-lg text-sm sm:text-base text-stone-800 font-medium">
              「{{ sake.quote }}」
            </div>

            <!-- 5パラメータゲージ（1〜5目盛り） -->
            <div class="mt-4 space-y-2.5">
              <div
                v-for="m in meters(sake)"
                :key="m.key"
                class="grid grid-cols-[88px_1fr_24px] items-center gap-3 text-xs sm:text-sm"
              >
                <div class="flex items-baseline justify-between pr-1">
                  <span class="font-bold text-stone-700">{{ m.label }}</span>
                  <span class="text-[11px] text-stone-400">{{ m.sub }}</span>
                </div>
                <div class="grid grid-cols-5 gap-1.5">
                  <span
                    v-for="n in 5"
                    :key="n"
                    :class="[
                      'h-2.5 rounded-full transition-colors',
                      n <= m.value ? m.barColor : 'bg-stone-100'
                    ]"
                  />
                </div>
                <span class="text-right font-mono font-bold text-stone-700">{{ m.value }}</span>
              </div>
            </div>

            <!-- 相性おつまみ -->
            <div class="mt-4 pt-3.5 border-t border-stone-100 flex items-center gap-2.5 text-xs sm:text-sm">
              <span class="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded shrink-0">
                相性おつまみ
              </span>
              <span class="text-stone-700 font-medium truncate">{{ sake.pairing }}</span>
            </div>
          </div>

          <!-- アフィリエイトリンクボタン -->
          <div class="mt-5 grid grid-cols-2 gap-3">
            <a
              :href="sake.rakutenUrl"
              target="_blank"
              rel="noopener noreferrer sponsored"
              class="text-center py-3 px-3 rounded-xl bg-[#BF0000] hover:bg-[#a30000] text-white text-sm sm:text-base font-bold transition shadow-sm"
            >
              楽天市場で探す &gt;
            </a>
            <a
              :href="sake.amazonUrl"
              target="_blank"
              rel="noopener noreferrer sponsored"
              class="text-center py-3 px-3 rounded-xl bg-[#FF9900] hover:bg-[#e68a00] text-stone-950 text-sm sm:text-base font-bold transition shadow-sm"
            >
              Amazonで探す &gt;
            </a>
          </div>
        </article>
      </div>
    </main>
  </div>
</template>