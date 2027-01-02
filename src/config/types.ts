// Типы данных конфигурационного файла aige.config.jsonc

export interface FontFaceConfig {
  family: string
  src: string
  weight: string
  style: string
}

export interface PreviewProjectConfig {
  /** Папка runtime-сборки preview/web рядом с aige.config.jsonc */
  dir: string
  /** Сцена по умолчанию для preview */
  defaultScene: string
  /** Явное сопоставление редактируемой сцены и top-level сцены запуска */
  sceneRoots: Record<string, string>
  /** Адрес preview-сервера */
  host: string
  /** Порт Nitro; 0 — автоматически подобрать свободный */
  port: number
  /** Референсные размеры рендерера по умолчанию */
  refWidth: number
  refHeight: number
  maxDpr: number
}

export interface ViewportGridLevelsConfig {
  widths: [number, number, number]
  scales: [number, number, number]
}

export interface ViewportGridConfig {
  step: number
  majorStep: number
  lineAlpha: number
  majorLineAlpha: number
  background: string
  lineColor: string
  levels: ViewportGridLevelsConfig
}

export interface EditorViewportConfig {
  grid: ViewportGridConfig
}

export interface ProjectEditorConfig {
  viewport: EditorViewportConfig
}

export interface ProjectConfig {
  entry: string
  outDir: string
  bundleName: string
  basePath: string
  scenesDir: string
  assetsDir: string
  indexHtml: string
  minify: boolean
  target: string
  sourcemap: boolean
  fonts: Array<FontFaceConfig>
  preview: PreviewProjectConfig
  editor: ProjectEditorConfig
}

export interface ViewportGridConfigInput {
  step?: number
  majorStep?: number
  lineAlpha?: number
  majorLineAlpha?: number
  background?: string
  lineColor?: string
  levels?: {
    widths?: [number, number, number]
    scales?: [number, number, number]
  }
}

export interface ProjectConfigInput {
  entry?: string
  outDir?: string
  bundleName?: string
  basePath?: string
  scenesDir?: string
  assetsDir?: string
  indexHtml?: string
  minify?: boolean
  target?: string
  sourcemap?: boolean
  fonts?: Array<Partial<FontFaceConfig>>
  preview?: Partial<PreviewProjectConfig>
  editor?: {
    viewport?: {
      grid?: ViewportGridConfigInput
    }
  }
}

/** JSON-совместимый снимок конфига для передачи в webview */
export type ProjectConfigSnapshot = ProjectConfig
