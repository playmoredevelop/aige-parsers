import { BUILTIN_SCENE_TYPES, SCENE_OBJECT_BASE_FIELDS } from './schema.js'
import type { SceneFieldSchema, SceneNode, SceneTypeSchema } from './types.js'

export type SceneNodeFactory<T = unknown> = () => T

// Реестр типов объектов сцены: хранит описания полей и фабрики экземпляров.
// Позволяет подключать новые типы объектов без изменения парсера и стора.
const typeSchemas = new Map<string, SceneTypeSchema>()
const nodeFactories = new Map<string, SceneNodeFactory>()
const keyByConstructor = new Map<Function, string>()
const keyByInstance = new WeakMap<object, string>()

// Регистрирует/обновляет описание типа объекта сцены
export function register_scene_type(schema: SceneTypeSchema): void {
  typeSchemas.set(schema.key, schema)
}

// Регистрирует фабрику экземпляров для типа (например, классы редактора)
export function register_scene_factory<T>(key: string, factory: SceneNodeFactory<T>): void {
  nodeFactories.set(key, factory as SceneNodeFactory)
}

// Описание типа по ключу
export function get_scene_type_schema(key: string): SceneTypeSchema | undefined {
  return typeSchemas.get(key)
}

// Все зарегистрированные типы объектов
export function list_scene_types(): SceneTypeSchema[] {
  return [...typeSchemas.values()]
}

// Собирает поля типа с учётом наследования parent
export function get_scene_fields(key: string): SceneFieldSchema[] {
  const fields = new Map<string, SceneFieldSchema>()
  let current = typeSchemas.get(key)
  const visited = new Set<string>()
  while (current && !visited.has(current.key)) {
    visited.add(current.key)
    for (const [fieldKey, field] of Object.entries(current.fields)) {
      if (!fields.has(fieldKey)) fields.set(fieldKey, field)
    }
    current = current.parent ? typeSchemas.get(current.parent) : undefined
  }
  return [...fields.values()]
}

// Описание конкретного поля типа
export function get_scene_field_schema(typeKey: string, fieldKey: string): SceneFieldSchema | undefined {
  return get_scene_fields(typeKey).find((field) => field.key === fieldKey)
}

// Ключ типа объекта по экземпляру/конструктору/полю class
export function get_scene_node_type(node: object): string {
  const cached = keyByInstance.get(node)
  if (cached) return cached
  const ctor = (node as { constructor?: unknown }).constructor
  if (typeof ctor === 'function') {
    const byCtor = keyByConstructor.get(ctor as Function)
    if (byCtor) return byCtor
  }
  const explicit = (node as { class?: unknown }).class
  if (typeof explicit === 'string' && explicit) return explicit
  if (typeof ctor === 'function' && ctor !== Object) return ctor.name
  return 'SceneContainer'
}

// Создаёт экземпляр объекта сцены по ключу типа (фабрика или плоский объект)
export function create_scene_node(typeKey: string): SceneNode {
  const factory = nodeFactories.get(typeKey)
  if (factory) {
    const node = factory() as object
    keyByInstance.set(node, typeKey)
    const ctor = (node as { constructor?: unknown }).constructor
    if (typeof ctor === 'function' && ctor !== Object) keyByConstructor.set(ctor as Function, typeKey)
    return node as unknown as SceneNode
  }
  const fields = get_scene_fields(typeKey)
  const node: Record<string, unknown> = { class: typeKey }
  for (const field of fields) {
    if (field.key === 'children' || field.hidden) {
      if (field.key === 'children') node.children = []
      continue
    }
    if (field.key === 'id' || field.key === 'class') continue
    node[field.key] = clone_default(field.default)
  }
  // базовые поля объекта, даже если тип не описан в схеме
  if (typeKey !== 'Scene') {
    for (const [fieldKey, field] of Object.entries(SCENE_OBJECT_BASE_FIELDS)) {
      if (fieldKey === 'children' || fieldKey in node) continue
      node[fieldKey] = clone_default(field.default)
    }
    if (!Array.isArray(node.children)) node.children = []
  }
  if (!('id' in node)) node.id = ''
  if (!('name' in node)) node.name = ''
  return node as unknown as SceneNode
}

// Создаёт корневой документ сцены (через фабрику Scene, если она зарегистрирована)
export function create_scene_root(): Record<string, unknown> {
  const factory = nodeFactories.get('Scene')
  if (factory) {
    const scene = factory() as object
    keyByInstance.set(scene, 'Scene')
    const ctor = (scene as { constructor?: unknown }).constructor
    if (typeof ctor === 'function' && ctor !== Object) keyByConstructor.set(ctor as Function, 'Scene')
    return scene as unknown as Record<string, unknown>
  }
  return { class: 'Scene', version: 1, name: '', objects: [] }
}

// Глубокая копия значения по умолчанию из схемы
function clone_default(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(clone_default)
  if (value && typeof value === 'object') return { ...(value as Record<string, unknown>) }
  return value
}

// Регистрирует встроенные описания типов при импорте пакета
for (const schema of BUILTIN_SCENE_TYPES) {
  register_scene_type(schema)
}
