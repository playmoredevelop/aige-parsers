import type { LayoutNode } from './layout.js'
import { parse_viewport_camera } from './parser.js'
import type { EditorConfig, SceneData, SceneDocument, SceneHierarchy, SceneObjectData } from './types.js'

// Части документа сцены для хранения в сторе
export interface SceneStoreParts {
  scene: SceneData
  objects: Record<string, SceneObjectData>
  hierarchy: SceneHierarchy
  editor_config: EditorConfig
}

// Разбирает документ сцены на данные сцены, плоские объекты, иерархию и конфиг редактора
export function split_scene_document(document: SceneDocument): SceneStoreParts {
  const editor_config: EditorConfig = {}
  if (document.layout) editor_config.layout = document.layout
  if (Array.isArray(document.swatches) && document.swatches.length > 0) {
    editor_config.swatches = [...document.swatches]
  }
  const viewport_camera = parse_viewport_camera(document.viewportCamera)
  if (viewport_camera) editor_config.viewportCamera = viewport_camera
  const scene: SceneData = { version: document.version, name: document.name }
  if (document.class) scene.class = document.class
  if (document.classPath) scene.classPath = document.classPath
  const skip = new Set(['version', 'name', 'class', 'classPath', 'objects', 'hierarchy', 'layout', 'swatches', 'viewportCamera'])
  for (const [key, value] of Object.entries(document)) {
    if (skip.has(key)) continue
    if (typeof value === 'function' || value === undefined) continue
    scene[key] = value
  }
  return {
    scene,
    objects: { ...document.objects },
    hierarchy: {
      roots: [...document.hierarchy.roots],
      nodes: Object.fromEntries(
        Object.entries(document.hierarchy.nodes).map(([id, node]) => [
          id,
          { ...node, children: Array.isArray(node.children) ? [...node.children] : [] }
        ])
      )
    },
    editor_config
  }
}

// Собирает документ сцены из данных стора; layout из аргумента важнее конфига редактора
export function combine_scene_document(
  scene: SceneData | null,
  objects: Record<string, SceneObjectData>,
  hierarchy: SceneHierarchy,
  editor_config: EditorConfig,
  layout_override?: LayoutNode
): SceneDocument {
  const layout = layout_override ?? editor_config.layout
  const document: SceneDocument = {
    version: 2,
    name: scene?.name ?? '',
    objects,
    hierarchy
  }
  if (scene) {
    const skip = new Set(['version', 'name', 'class', 'classPath', 'objects', 'hierarchy', 'layout', 'swatches', 'viewportCamera'])
    for (const [key, value] of Object.entries(scene)) {
      if (skip.has(key)) continue
      if (typeof value === 'function' || value === undefined) continue
      document[key] = value
    }
  }
  if (scene?.class) document.class = scene.class
  if (scene?.classPath) document.classPath = scene.classPath
  if (layout) document.layout = layout
  if (Array.isArray(editor_config.swatches) && editor_config.swatches.length > 0) {
    document.swatches = [...editor_config.swatches]
  }
  const viewport_camera = parse_viewport_camera(editor_config.viewportCamera)
  if (viewport_camera) document.viewportCamera = viewport_camera
  return document
}
