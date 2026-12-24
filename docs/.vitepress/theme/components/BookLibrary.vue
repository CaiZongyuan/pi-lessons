<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'
import { withBase } from 'vitepress'
import { useI18n } from '../lib/i18n'

const ZeroToHeroEvolutionLab = defineAsyncComponent(
  () => import('../labs/ZeroToHeroEvolutionLab.vue'),
)

const { t, localizePath } = useI18n()

const books = computed(() => [
  {
    id: '01',
    title: t.value.book1Title,
    subtitle: t.value.book1Subtitle,
    description: t.value.book1Desc,
    path: localizePath('/pi-agent/'),
    coverClass: '',
    status: t.value.book1Status,
  },
  {
    id: '02',
    title: t.value.book2Title,
    subtitle: t.value.book2Subtitle,
    description: t.value.book2Desc,
    path: localizePath('/pi-durable/'),
    coverClass: 'durable-cover',
    status: t.value.book2Status,
  },
  {
    id: '03',
    title: t.value.book3Title,
    subtitle: t.value.book3Subtitle,
    description: t.value.book3Desc,
    path: localizePath('/pi-roam/'),
    coverClass: 'roam-cover',
    status: t.value.book3Status,
  },
])
</script>

<template>
  <main class="library-page">
    <header class="library-intro">
      <p class="eyebrow">{{ t.eyebrow }}</p>
      <h1>{{ t.heroTitle }}<span>{{ t.heroSubtitle }}</span></h1>
      <p class="library-caption">{{ t.heroCaption }}</p>
    </header>

    <div class="book-shelf">
      <a v-for="book in books" :key="book.id" :href="withBase(book.path)" class="book-entry">
        <div class="book-cover" :class="book.coverClass">
          <span class="cover-top">PI TECHNICAL SERIES <span>{{ book.id }}</span></span>
          <div class="cover-title">{{ book.title }}<small>{{ book.subtitle }}</small></div>
          <svg v-if="book.id === '03'" viewBox="0 0 400 110" aria-hidden="true">
            <path d="M26 55H110M155 55H245M290 55H374" />
            <circle cx="26" cy="55" r="7" />
            <rect x="110" y="34" width="45" height="42" rx="4" />
            <rect x="245" y="20" width="45" height="28" rx="3" />
            <rect x="245" y="62" width="45" height="28" rx="3" />
            <circle cx="374" cy="55" r="7" />
            <path d="M155 46L245 34M155 64L245 76M290 34L367 55M290 76L367 55" class="secondary-wire" />
          </svg>
          <svg v-else viewBox="0 0 400 110" aria-hidden="true">
            <path d="M20 55H120M165 55H265M310 55H380" />
            <rect x="120" y="33" width="45" height="45" />
            <rect x="265" y="33" width="45" height="45" />
            <circle cx="20" cy="55" r="6" />
            <circle cx="380" cy="55" r="6" />
            <path d="M142 33V10H288V33M142 78V100H288V78" class="secondary-wire" />
          </svg>
          <span class="cover-bottom">{{ t.coverFooterLeft }}<span>{{ t.coverFooterRight }}</span></span>
        </div>

        <div class="book-info">
          <div>
            <h2>{{ book.title }}</h2>
            <p>{{ book.description }}</p>
          </div>
          <span class="book-link">{{ t.enterReading }} ↗</span>
        </div>
        <span class="book-status">{{ book.status }}</span>
      </a>
    </div>

    <section class="zth-home-section" aria-labelledby="zth-home-heading">
      <div class="zth-home-head">
        <p class="eyebrow zth-eyebrow">{{ t.zthSectionEyebrow }}</p>
        <h2 id="zth-home-heading">{{ t.zthSectionTitle }}</h2>
        <p class="zth-home-lead">{{ t.zthSectionLead }}</p>
      </div>
      <ZeroToHeroEvolutionLab />
    </section>

    <footer class="library-end">
      <span>{{ t.libraryStats }}</span>
      <span class="library-end-links">
        <a :href="withBase(localizePath('/changelog'))">{{ t.changelogLink }}</a>
        <span aria-hidden="true"> · </span>
        <a :href="withBase(localizePath('/contributing'))">{{ t.contributingLink }}</a>
        <span aria-hidden="true"> · </span>
        <span>{{ t.librarySourceNote }}</span>
      </span>
    </footer>
  </main>
</template>

<style scoped>
.zth-home-section {
  margin-top: 56px;
  padding: 26px 24px 22px;
  border: 1px solid var(--line);
  border-top: 3px solid var(--navy);
  background: var(--panel);
}
.zth-home-head {
  margin-bottom: 18px;
}
.zth-eyebrow {
  margin-bottom: 10px;
}
.zth-home-head h2 {
  margin: 0 0 8px;
  font: 600 26px/1.35 Manrope, var(--vp-font-family-base);
  letter-spacing: -0.025em;
  color: #161d27;
}
.zth-home-lead {
  margin: 0;
  font-size: 15px;
  line-height: 1.75;
  color: #505b68;
  max-width: 820px;
}
.library-end-links a {
  color: #325474;
  text-decoration: underline;
}
@media (max-width: 680px) {
  .zth-home-section {
    padding: 18px 14px;
    margin-top: 40px;
  }
  .zth-home-head h2 {
    font-size: 21px;
  }
  .library-end {
    flex-direction: column;
    gap: 8px;
  }
}
</style>
