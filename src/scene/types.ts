import type { LayoutNode } from './layout.js'

// Плоский объект сцены: ключ в objects — id объекта
export interface SceneObjectData {
  class?: string
  [key: string]: unknown
}

// Узел структуры вложенности сцены: дети по id и дополнительные данные редактора
export interface SceneHierarchyNode {
  children?: Array<string>
  editor?: Record<string, unknown>
  [key: string]: unknown
}

// Структура вложенности и порядка отрисовки сцены
export interface SceneHierarchy {
  roots: Array<string>
  nodes: Record<string, SceneHierarchyNode>
}

// Данные самой сцены (без объектов и конфига редактора)
export interface SceneData {
  version: 2
  name: string
  /** Ключ класса сцены (необязателен: сцена может быть разметкой без класса) */
  class?: string
  /** Путь к файлу класса сцены относительно корня проекта игры */
  classPath?: string
  /** Пользовательские поля корня сцены / overrides класса игры */
  [key: string]: unknown
}

// Камера вьюпорта редактора: мировой центр вида и масштаб (1 = 100%)
export interface ViewportCamera {
  x: number
  y: number
  zoom: number
}

// Конфиг редактора, хранящийся в файле сцены
export interface EditorConfig {
  layout?: LayoutNode
  // Сетка сохранённых цветов: 0xRRGGBBAA, null — пустая ячейка
  swatches?: (string | null)[]
  viewportCamera?: ViewportCamera
}

// Корневая структура файла .scene: плоская карта объектов + отдельная иерархия
export interface SceneDocument extends SceneData {
  objects: Record<string, SceneObjectData>
  hierarchy: SceneHierarchy
  layout?: LayoutNode
  swatches?: (string | null)[]
  viewportCamera?: ViewportCamera
  [key: string]: unknown
}

// Положение вставки объекта относительно другого объекта дерева
export type InsertPosition = 'before' | 'after' | 'inside'
