<script setup lang="ts">
import { withBase } from 'vitepress'

const books = [
  {
    id: '01',
    title: 'Pi 1.04',
    subtitle: 'TECHNICAL MANUAL · +v1.11',
    description: '编码智能体的系统提示词、工具、会话压缩，以及 v1.11 pi-schema 与 Gondolin 隔离演进。',
    path: '/pi-104/',
    coverClass: '',
    status: '已收录 · 8 个章节、11 个交互实验室与参考资料',
  },
  {
    id: '02',
    title: 'Pi Durable',
    subtitle: 'TECHNICAL SERIES · +v1.11',
    description: '原子提交、崩溃恢复、任务状态机与实时观察，以及 v1.11 组提交、Chord 集成与 pi-env 远程守护。',
    path: '/pi-durable/',
    coverClass: 'durable-cover',
    status: '已收录 · 11 个章节、12 个交互实验室与参考资料',
  },
  {
    id: '03',
    title: 'Pi Roam',
    subtitle: 'AGENTIC OS · v1.11.0',
    description: '一人一台 Pi：Chord 跨进程活对象热重载、Things/World 权限引擎、55 MiB Worker 与沙箱 Widgets。',
    path: '/pi-roam/',
    coverClass: 'roam-cover',
    status: '最新收录 · 6 个章节、4 个交互实验室与参考资料',
  },
]
</script>

<template>
  <main class="library-page">
    <header class="library-intro">
      <p class="eyebrow">PI / TECHNICAL LIBRARY · v1.11.0</p>
      <h1>技术文库<span>从系统结构，读懂智能体。</span></h1>
      <p class="library-caption">选择一本书，开始阅读；按 Ctrl/⌘ + K 可跨三本书直达章节与交互实验室。</p>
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
          <span class="cover-bottom">系统 · 接口 · 实践<span>中文阅读版</span></span>
        </div>

        <div class="book-info">
          <div>
            <h2>{{ book.title }}</h2>
            <p>{{ book.description }}</p>
          </div>
          <span class="book-link">进入阅读 ↗</span>
        </div>
        <span class="book-status">{{ book.status }}</span>
      </a>
    </div>

    <footer class="library-end">
      <span>03 本书籍 · 27 个交互实验室</span>
      <span>源码对照至 Pi Monorepo v1.11.0（a6f957f）</span>
    </footer>
  </main>
</template>
