import { parse_layout_node } from './layout.js'
import type { SceneDocument, SceneHierarchy, SceneHierarchyNode, SceneObjectData, ViewportCamera } from './types.js'

const KNOWN_ROOT_KEYS = new Set(['version', 'name', 'class', 'classPath', 'objects', 'hierarchy', 'layout', 'swatches', 'viewportCamera'])

/** Проверяет и нормализует камеру вьюпорта из файла сцены */
export function parse_viewport_camera(raw: unknown): ViewportCamera | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const source = raw as Record<string, unknown>
  if (typeof source.x !== 'number' || !Number.isFinite(source.x)) return undefined
  if (typeof source.y !== 'number' || !Number.isFinite(source.y)) return undefined
  if (typeof source.zoom !== 'number' || !Number.isFinite(source.zoom) || source.zoom <= 0) return undefined
  return { x: source.x, y: source.y, zoom: source.zoom }
}

// Копирует пользовательские поля корня сцены
export function copy_root_extras(
  source: Record<string, unknown>,
  target: Record<string, unknown>
): void {
  for (const [key, value] of Object.entries(source)) {
    if (KNOWN_ROOT_KEYS.has(key)) continue
    if (typeof value === 'function' || value === undefined) continue
    target[key] = value
  }
}

// Нормализует плоский объект сцены: гарантирует class и отсутствие children
export function normalize_scene_object(raw: unknown): SceneObjectData {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const object: SceneObjectData = {}
  for (const [key, value] of Object.entries(source)) {
    if (key === 'children') continue
    if (typeof value === 'function' || value === undefined) continue
    object[key] = value
  }
  if (typeof object.class !== 'string' || !object.class) object.class = 'SceneContainer'
  return object
}

// Нормализует структуру вложенности сцены
export function normalize_scene_hierarchy(raw: unknown): SceneHierarchy {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const raw_nodes = (source.nodes && typeof source.nodes === 'object' ? source.nodes : {}) as Record<string, unknown>
  const nodes: Record<string, SceneHierarchyNode> = {}
  for (const [id, raw_node] of Object.entries(raw_nodes)) {
    const node_source = (raw_node && typeof raw_node === 'object' ? raw_node : {}) as Record<string, unknown>
    const node: SceneHierarchyNode = {}
    for (const [key, value] of Object.entries(node_source)) {
      if (key === 'children') continue
      if (typeof value === 'function' || value === undefined) continue
      node[key] = value
    }
    node.children = Array.isArray(node_source.children)
      ? node_source.children.filter((child: unknown): child is string => typeof child === 'string')
      : []
    nodes[id] = node
  }
  const roots = Array.isArray(source.roots)
    ? source.roots.filter((root: unknown): root is string => typeof root === 'string')
    : []
  return { roots, nodes }
}

// Пустая сцена по умолчанию (для нового/пустого файла)
export function create_empty_scene(name: string): SceneDocument {
  return {
    version: 2,
    name,
    objects: {},
    hierarchy: { roots: [], nodes: {} }
  }
}

// Парсит текст файла .scene; при ошибке/несовместимом формате возвращает пустую сцену
export function parse_scene(text: string, fileName: string): SceneDocument {
  try {
    const data = JSON.parse(text)
    if (
      data &&
      typeof data === 'object' &&
      data.version === 2 &&
      typeof data.name === 'string' &&
      data.objects &&
      typeof data.objects === 'object' &&
      !Array.isArray(data.objects)
    ) {
      const objects: Record<string, SceneObjectData> = {}
      for (const [id, value] of Object.entries(data.objects as Record<string, unknown>)) {
        objects[id] = normalize_scene_object(value)
      }
      const document: SceneDocument = {
        version: 2,
        name: data.name,
        objects,
        hierarchy: normalize_scene_hierarchy(data.hierarchy)
      }
      if (typeof data.class === 'string' && data.class) document.class = data.class
      if (typeof data.classPath === 'string' && data.classPath) document.classPath = data.classPath
      const layout = parse_layout_node(data.layout)
      if (layout) document.layout = layout
      if (Array.isArray(data.swatches)) {
        document.swatches = data.swatches.map((item: unknown) => (typeof item === 'string' ? item : null))
      }
      const viewport_camera = parse_viewport_camera(data.viewportCamera)
      if (viewport_camera) document.viewportCamera = viewport_camera
      copy_root_extras(data as Record<string, unknown>, document as unknown as Record<string, unknown>)
      return document
    }
  } catch {
    // невалидный JSON — сцена заново инициализируется
  }
  return create_empty_scene(fileName.replace(/\.scene$/, ''))
}

function serialize_inline(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(item => serialize_inline(item)).join(', ')}]`
  if (value && typeof value === 'object') return JSON.stringify(value)
  const text = JSON.stringify(value)
  return text === undefined ? 'null' : text
}

function serialize_scene_value(value: unknown, indent: number): string {
  // @ai массивы (например bonePoses: [x, y, rotation, scaleX, scaleY]) пишутся в одну строку
  if (Array.isArray(value)) return serialize_inline(value)
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined && typeof item !== 'function')
    if (entries.length === 0) return '{}'
    const pad = ' '.repeat(indent + 2)
    const lines = entries.map(([key, item]) => `${pad}${JSON.stringify(key)}: ${serialize_scene_value(item, indent + 2)}`)
    return `{\n${lines.join(',\n')}\n${' '.repeat(indent)}}`
  }
  const text = JSON.stringify(value)
  return text === undefined ? 'null' : text
}

// Сериализует сцену в текст файла .scene (плоский формат, pretty-json; массивы в одну строку)
export function serialize_scene(scene: SceneDocument): string {
  const data: Record<string, unknown> = {
    version: 2,
    name: scene.name
  }
  if (scene.class) data.class = scene.class
  if (scene.classPath) data.classPath = scene.classPath
  copy_root_extras(scene as unknown as Record<string, unknown>, data)
  data.objects = scene.objects
  data.hierarchy = scene.hierarchy
  if (scene.layout) data.layout = scene.layout
  if (Array.isArray(scene.swatches) && scene.swatches.length > 0) data.swatches = [...scene.swatches]
  if (scene.viewportCamera) data.viewportCamera = { ...scene.viewportCamera }
  return `${serialize_scene_value(data, 0)}\n`
}
