// Универсальная схема конфига aige.config.jsonc и единое хранилище defaults

export interface ConfigSchemaMeta {
  label?: string
  description?: string
}

export interface ConfigSectionSchema extends ConfigSchemaMeta {
  kind: 'section'
  fields: Record<string, ConfigSchema>
}

export interface ConfigStringSchema extends ConfigSchemaMeta {
  kind: 'string'
  default: string
  trim?: boolean
  allow_empty?: boolean
}

export interface ConfigNumberSchema extends ConfigSchemaMeta {
  kind: 'number'
  default: number
  min?: number
  max?: number
  step?: number
  integer?: boolean
  positive?: boolean
}

export interface ConfigBooleanSchema extends ConfigSchemaMeta {
  kind: 'boolean'
  default: boolean
}

export interface ConfigColorSchema extends ConfigSchemaMeta {
  kind: 'color'
  default: string
  allow_empty?: boolean
}

export interface ConfigTupleSchema extends ConfigSchemaMeta {
  kind: 'tuple'
  default: Array<number>
  length: number
  min?: number
  max?: number
  integer?: boolean
  positive?: boolean
}

export interface ConfigRecordSchema extends ConfigSchemaMeta {
  kind: 'record'
  default: Record<string, string>
  value: ConfigSchema
}

export interface ConfigArraySchema extends ConfigSchemaMeta {
  kind: 'array'
  default: Array<unknown>
  item: ConfigSchema
  filter?: (item: unknown, index: number) => boolean
}

export type ConfigSchema =
  | ConfigSectionSchema
  | ConfigStringSchema
  | ConfigNumberSchema
  | ConfigBooleanSchema
  | ConfigColorSchema
  | ConfigTupleSchema
  | ConfigRecordSchema
  | ConfigArraySchema

export interface ConfigStringOptions extends ConfigSchemaMeta {
  trim?: boolean
  allow_empty?: boolean
}

export interface ConfigNumberOptions extends ConfigSchemaMeta {
  min?: number
  max?: number
  step?: number
  integer?: boolean
  positive?: boolean
}

export interface ConfigColorOptions extends ConfigSchemaMeta {
  allow_empty?: boolean
}

export interface ConfigTupleOptions extends ConfigSchemaMeta {
  min?: number
  max?: number
  integer?: boolean
  positive?: boolean
}

export interface ConfigArrayOptions extends ConfigSchemaMeta {
  filter?: (item: unknown, index: number) => boolean
}

export interface ConfigRecordOptions extends ConfigSchemaMeta {
  value?: ConfigSchema
}

/** Секция конфига: вложенный объект с фиксированным набором полей */
export function section(fields: Record<string, ConfigSchema>, meta: ConfigSchemaMeta = {}): ConfigSectionSchema {
  return { kind: 'section', fields, ...meta }
}

/** Строковое поле конфига */
export function string_field(default_value: string, options: ConfigStringOptions = {}): ConfigStringSchema {
  return { kind: 'string', default: default_value, ...options }
}

/** Числовое поле конфига */
export function number_field(default_value: number, options: ConfigNumberOptions = {}): ConfigNumberSchema {
  return { kind: 'number', default: default_value, ...options }
}

/** Булево поле конфига */
export function boolean_field(default_value: boolean, meta: ConfigSchemaMeta = {}): ConfigBooleanSchema {
  return { kind: 'boolean', default: default_value, ...meta }
}

/** Цветовое поле конфига (hex-строка; пустая строка — авто/не задано) */
export function color_field(default_value: string, options: ConfigColorOptions = {}): ConfigColorSchema {
  return { kind: 'color', default: default_value, ...options }
}

/** Кортеж фиксированной длины из чисел */
export function tuple_field(default_value: Array<number>, options: ConfigTupleOptions = {}): ConfigTupleSchema {
  return { kind: 'tuple', default: [...default_value], length: default_value.length, ...options }
}

/** Словарь строк по ключам */
export function record_field(default_value: Record<string, string>, options: ConfigRecordOptions = {}): ConfigRecordSchema {
  return {
    kind: 'record',
    default: { ...default_value },
    value: options.value ?? string_field('', { allow_empty: true }),
    ...(options.label !== undefined ? { label: options.label } : {}),
    ...(options.description !== undefined ? { description: options.description } : {})
  }
}

/** Массив элементов по схеме */
export function array_field(default_value: Array<unknown>, item: ConfigSchema, options: ConfigArrayOptions = {}): ConfigArraySchema {
  return { kind: 'array', default: [...default_value], item, ...options }
}

const font_face_schema = section({
  family: string_field('', { trim: true, label: 'Семейство шрифта' }),
  src: string_field('', { trim: true, label: 'Путь к файлу шрифта' }),
  weight: string_field('400', { trim: true, label: 'Начертание' }),
  style: string_field('normal', { trim: true, label: 'Стиль' })
})

/** Полная схема aige.config.jsonc; новые настройки добавляются сюда */
export const project_config_schema = section({
  entry: string_field('src/main.ts', { label: 'Точка входа', description: 'Точка входа игры относительно корня проекта' }),
  outDir: string_field('build', { label: 'Папка сборки', description: 'Папка production-сборки' }),
  bundleName: string_field('game.js', { label: 'Имя бандла', description: 'Имя итогового JS-бандла' }),
  basePath: string_field('public/', { label: 'Базовый путь ассетов', description: 'URL-префикс ассетов движка' }),
  scenesDir: string_field('scenes', { label: 'Папка сцен', description: 'Папка .scene-файлов' }),
  assetsDir: string_field('public', { label: 'Папка ассетов', description: 'Папка ассетов проекта' }),
  indexHtml: string_field('index.html', { label: 'HTML-шаблон', description: 'HTML-шаблон; %BUNDLE% заменяется на bundleName' }),
  minify: boolean_field(true, { label: 'Минификация', description: 'Минификация бандла' }),
  target: string_field('es2022', { label: 'Цель сборки', description: 'Цель esbuild' }),
  sourcemap: boolean_field(false, { label: 'Source map', description: 'Source map (linked)' }),
  fonts: array_field([], font_face_schema, {
    label: 'Шрифты проекта',
    filter: (item) => Boolean(item && typeof item === 'object' && (item as { family?: unknown }).family && (item as { src?: unknown }).src)
  }),
  preview: section({
    dir: string_field('preview', { trim: true, label: 'Папка preview', description: 'Папка runtime-сборки preview/web рядом с aige.config.jsonc' }),
    defaultScene: string_field('', { trim: true, allow_empty: true, label: 'Сцена preview', description: 'Сцена запуска preview по умолчанию' }),
    sceneRoots: record_field({}, { label: 'Карта сцен', description: 'Явная карта редактируемая сцена → top-level сцена запуска' }),
    host: string_field('127.0.0.1', { trim: true, label: 'Хост preview', description: 'Адрес Nitro preview-сервера' }),
    port: number_field(0, { min: 0, integer: true, label: 'Порт preview', description: 'Порт Nitro; 0 — автоматически подобрать свободный' }),
    refWidth: number_field(375, { positive: true, label: 'Ширина рендерера', description: 'Референсная ширина рендерера по умолчанию' }),
    refHeight: number_field(812, { positive: true, label: 'Высота рендерера', description: 'Референсная высота рендерера по умолчанию' }),
    maxDpr: number_field(2, { positive: true, label: 'Максимальный DPR', description: 'Максимальный DPR рендерера' })
  }),
  editor: section({
    viewport: section({
      grid: section({
        step: number_field(128, { positive: true, label: 'Шаг сетки', description: 'Шаг линий в мировых координатах' }),
        majorStep: number_field(0, { min: 0, label: 'Шаг ярких линий', description: '0 — ярких линий нет; желательно кратно step' }),
        lineAlpha: number_field(0.5, { min: 0, max: 1, step: 0.05, label: 'Прозрачность линий', description: 'Прозрачность обычных линий (0..1)' }),
        majorLineAlpha: number_field(0.9, { min: 0, max: 1, step: 0.05, label: 'Прозрачность ярких линий', description: 'Прозрачность ярких линий (0..1)' }),
        background: color_field('', { allow_empty: true, label: 'Фон сетки', description: 'Пусто — фон темы VS Code, затемнённый на 20%' }),
        lineColor: color_field('', { allow_empty: true, label: 'Цвет линий', description: 'Пусто — фон с добавленной контрастностью' }),
        levels: section({
          widths: tuple_field([0.5, 1, 2], { positive: true, label: 'Толщины линий', description: 'Три градации толщины линий (px экрана) от зума камеры' }),
          scales: tuple_field([0, 0.5, 3], { min: 0, label: 'Пороги зума', description: 'Три порога зума камеры для градаций толщины' })
        })
      })
    })
  })
})
