import type { LayoutNode } from './layout.js'

// Описание узла сцены в файле .scene.
// Все поля, кроме служебных, доступны как расширяемые данные конкретного типа.
export interface SceneNode {
  id: string
  name: string
  x: number
  y: number
  rotation: number
  scaleX: number
  scaleY: number
  pivotX: number
  pivotY: number
  visible: boolean
  children: SceneNode[]
}

// Данные самой сцены (без объектов и конфига редактора)
export interface SceneData {
  version: number
  name: string
}

// Конфиг редактора, хранящийся в файле сцены
export interface EditorConfig {
  layout?: LayoutNode
  // Сетка сохранённых цветов: 0xRRGGBBAA, null — пустая ячейка
  swatches?: (string | null)[]
}

// Корневая структура файла .scene (конфиг сцены целиком)
export interface SceneDocument<T extends SceneNode = SceneNode> extends SceneData {
  layout?: LayoutNode
  swatches?: (string | null)[]
  objects: T[]
}

// Положение вставки объекта относительно другого объекта дерева
export type InsertPosition = 'before' | 'after' | 'inside'

// Описание поля сцены/объекта для инспекторов и внешних инструментов
export interface SceneFieldSchema {
  key: string
  label: string
  description: string
  kind: 'string' | 'number' | 'boolean' | 'color' | 'image' | 'children' | 'layout' | 'unknown'
  default?: unknown
  readonly?: boolean
  hidden?: boolean
  min?: number
  max?: number
  step?: number
  options?: readonly unknown[]
  group?: string
}

// Описание типа объекта сцены
export interface SceneTypeSchema {
  key: string
  label: string
  description: string
  parent?: string
  fields: Record<string, SceneFieldSchema>
}

// Результат загрузки файла сцены
export interface SceneLoadResult<T extends SceneNode = SceneNode> {
  scene: SceneDocument<T>
  valid: boolean
  fileName: string
}
