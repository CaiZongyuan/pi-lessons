import { computed } from 'vue'
import { useData } from 'vitepress'
import { normalizeLocale, type SiteLocale } from './i18n'
import { mapRouteToLocale } from './locale-routes'

function localeKeyToSiteLocale(key: string): SiteLocale {
  if (key === 'root') return 'en'
  return normalizeLocale(key)
}

export function useLangs({ correspondingLink = false } = {}) {
  const { site, localeIndex, page, theme, hash } = useData()

  const currentLang = computed(() => ({
    label: site.value.locales[localeIndex.value]?.label,
    link:
      site.value.locales[localeIndex.value]?.link ||
      (localeIndex.value === 'root' ? '/' : `/${localeIndex.value}/`),
  }))

  const localeLinks = computed(() => {
    const currentPath = '/' + (page.value.relativePath || '')
    return Object.entries(site.value.locales).flatMap(([key, value]) => {
      if (currentLang.value.label === value.label) return []
      const targetLocale = localeKeyToSiteLocale(key)
      const fallbackHome = value.link || (key === 'root' ? '/' : `/${key}/`)
      let target =
        theme.value.i18nRouting !== false && correspondingLink
          ? mapRouteToLocale(currentPath, targetLocale)
          : fallbackHome
      if (!site.value.cleanUrls && !target.endsWith('/')) {
        target = `${target}.html`
      }
      return {
        text: value.label,
        link: target + hash.value,
      }
    })
  })

  return { localeLinks, currentLang }
}
