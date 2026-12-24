import { computed, ref } from 'vue'

const SIDEBAR_KEY = 'pi-docs:sidebar-hidden'
const ASIDE_KEY = 'pi-docs:aside-hidden'

const sidebarHidden = ref(false)
const asideHidden = ref(false)
let initialized = false
let savedBeforeWide: { sidebar: boolean; aside: boolean } | null = null

function notifyResize() {
  if (typeof window === 'undefined') return
  requestAnimationFrame(() => {
    window.dispatchEvent(new Event('resize'))
  })
}

function applyClasses() {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle('sidebar-hidden', sidebarHidden.value)
  document.documentElement.classList.toggle('aside-hidden', asideHidden.value)
  notifyResize()
}

export function initReadingLayout() {
  if (initialized || typeof window === 'undefined') return
  initialized = true
  try {
    sidebarHidden.value = localStorage.getItem(SIDEBAR_KEY) === '1'
    asideHidden.value = localStorage.getItem(ASIDE_KEY) === '1'
  } catch {}
  applyClasses()
}

export function setSidebarHidden(next: boolean) {
  sidebarHidden.value = next
  savedBeforeWide = null
  try {
    localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0')
  } catch {}
  applyClasses()
}

export function setAsideHidden(next: boolean) {
  asideHidden.value = next
  savedBeforeWide = null
  try {
    localStorage.setItem(ASIDE_KEY, next ? '1' : '0')
  } catch {}
  applyClasses()
}

export function setFocusWide(next: boolean) {
  if (next) {
    if (!sidebarHidden.value || !asideHidden.value) {
      savedBeforeWide = { sidebar: sidebarHidden.value, aside: asideHidden.value }
    }
    sidebarHidden.value = true
    asideHidden.value = true
  } else {
    sidebarHidden.value = savedBeforeWide?.sidebar ?? false
    asideHidden.value = savedBeforeWide?.aside ?? false
    savedBeforeWide = null
  }
  try {
    localStorage.setItem(SIDEBAR_KEY, sidebarHidden.value ? '1' : '0')
    localStorage.setItem(ASIDE_KEY, asideHidden.value ? '1' : '0')
  } catch {}
  applyClasses()
}

export function useReadingLayout() {
  const focusWide = computed(() => sidebarHidden.value && asideHidden.value)
  return {
    sidebarHidden,
    asideHidden,
    focusWide,
    initReadingLayout,
    setSidebarHidden,
    setAsideHidden,
    setFocusWide,
  }
}
