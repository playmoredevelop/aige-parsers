import { parse_layout_node, type LayoutNode } from './layout.js'
import { create_scene_node, create_scene_root, get_scene_node_type } from './registry.js'
import type { SceneDocument, SceneNode } from './types.js'

// Приводит значение из JSON к типу текущего значения поля объекта
function coerce_value(raw: unknown, current: unknown): unknown {
  if (typeof current === 'number') return typeof raw === 'number' ? raw : current
  if (typeof current === 'boolean') return typeof raw === 'boolean' ? raw : current
  if (typeof current === 'string') return typeof raw === 'string' ? raw : current
  return raw
}

// Создаёт объект нужного типа по ключу class; поля заполняются из JSON
function parse_object(raw: unknown): SceneNode {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const classKey = typeof source.class === 'string' && source.class ? source.class : 'SceneContainer'
  const obj = create_scene_node(classKey)
  const target = obj as unknown as Record<string, unknown>
  for (const key of Object.keys(target)) {
    if (key === 'children' || key === 'class') continue
    if (!(key in source)) continue
    target[key] = coerce_value(source[key], target[key])
  }
  // Неизвестные поля не теряем — это позволяет расширять набор типов сцены
  for (const [key, value] of Object.entries(source)) {
    if (key === 'children' || key === 'class') continue
    if (key in target) continue
    target[key] = value
  }
  obj.children = Array.isArray(source.children) ? source.children.map(parse_object) : []
  return obj
}

// Пустая сцена по умолчанию (для нового/пустого файла)
export function create_empty_scene(name: string): SceneDocument {
  const scene = create_scene_root()
  scene.version = 1
  scene.name = name
  scene.objects = []
  if ('layout' in scene) scene.layout = undefined
  return scene as unknown as SceneDocument
}

// Парсит текст файла .scene; при ошибке/несовместимом формате возвращает пустую сцену.
// Layout валидируется отдельно: невалидный отбрасывается
export function parse_scene(text: string, fileName: string): SceneDocument {
  try {
    const data = JSON.parse(text)
    if (
      data &&
      typeof data === 'object' &&
      data.version === 1 &&
      typeof data.name === 'string' &&
      Array.isArray(data.objects)
    ) {
      const scene = create_scene_root()
      scene.version = data.version
      scene.name = data.name
      scene.objects = data.objects.map(parse_object)
      const layout = parse_layout_node(data.layout)
      if (layout) scene.layout = layout as LayoutNode
      if (Array.isArray(data.swatches)) {
        scene.swatches = data.swatches
          .filter((item: unknown): item is string => typeof item === 'string')
          .slice(0, 14)
      }
      return scene as unknown as SceneDocument
    }
  } catch {
    // невалидный JSON — сцена заново инициализируется
  }
  return create_empty_scene(fileName.replace(/\.scene$/, ''))
}

// Сериализует один объект сцены в JSON-представление
function serialize_object(node: SceneNode): Record<string, unknown> {
  const data: Record<string, unknown> = { class: get_scene_node_type(node) }
  for (const [key, value] of Object.entries(node)) {
    if (key === 'children' || key === 'class') continue
    if (typeof value === 'function' || value === undefined) continue
    data[key] = value
  }
  const children = Array.isArray(node.children) ? node.children : []
  data.children = children.map(serialize_object)
  return data
}

// Сериализует сцену в текст файла .scene (pretty-json, формат версии 1)
export function serialize_scene(scene: SceneDocument, layoutOverride?: LayoutNode): string {
  const data: Record<string, unknown> = {
    version: scene.version,
    name: scene.name,
    objects: scene.objects.map(serialize_object)
  }
  const layout = layoutOverride ?? scene.layout
  if (layout) data.layout = layout
  if (Array.isArray(scene.swatches) && scene.swatches.length > 0) {
    data.swatches = scene.swatches.slice(0, 14)
  }
  return JSON.stringify(data, null, 2)
}
