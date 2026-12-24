import { defineAsyncComponent } from 'vue'
import DefaultTheme from 'vitepress/theme'
import Layout from './Layout.vue'
import BookLibrary from './components/BookLibrary.vue'
import BookFigure from './components/BookFigure.vue'
import LiveLab from './components/LiveLab.vue'
import SourceDisclosure from './components/SourceDisclosure.vue'
import AdjustableTable from './components/AdjustableTable.vue'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/700.css'
import '@fontsource/source-sans-3/400.css'
import '@fontsource/source-sans-3/600.css'
import '@fontsource/source-serif-4/400-italic.css'
import '@fontsource/jetbrains-mono/400.css'
import './style.css'

const ManualFigure = defineAsyncComponent(() => import('./components/ManualFigure.vue'))

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }: { app: any }) {
    app.component('BookLibrary', BookLibrary)
    app.component('ManualFigure', ManualFigure)
    app.component('BookFigure', BookFigure)
    app.component('LiveLab', LiveLab)
    app.component('SourceDisclosure', SourceDisclosure)
    app.component('AdjustableTable', AdjustableTable)
  },
}
