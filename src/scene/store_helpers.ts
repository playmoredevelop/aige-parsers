import type { LayoutNode } from './layout.js'
import type { EditorConfig, SceneData, SceneDocument, SceneNode } from './types.js'

// Части документа сцены для хранения в сторе
export interface SceneStoreParts {
  scene: SceneData
  objects: SceneNode[]
  editor_config: EditorConfig
}

// Находит объект по id в дереве сцены (рекурсивно) или null
export function find_object(objects: SceneNode[], id: string): SceneNode | null {
  for (const object of objects) {
    if (object.id === id) return object
    const found = find_object(object.children, id)
    if (found) return found
  }
  return null
}

// Разбирает конфиг сцены на данные сцены, объекты и конфиг редактора
export function split_scene_document(document: SceneDocument): SceneStoreParts {
  const editor_config: EditorConfig = {}
  if (document.layout) editor_config.layout = document.layout
  if (Array.isArray(document.swatches) && document.swatches.length > 0) {
    editor_config.swatches = document.swatches.slice(0, 14)
  }
  return {
    scene: { version: document.version, name: document.name },
    objects: document.objects,
    editor_config
  }
}

// Собирает конфиг сцены из данных стора; layout из аргумента важнее конфига редактора
export function combine_scene_document(
  scene: SceneData | null,
  objects: SceneNode[],
  editor_config: EditorConfig,
  layout_override?: LayoutNode
): SceneDocument {
  const layout = layout_override ?? editor_config.layout
  const document: SceneDocument = {
    version: scene?.version ?? 1,
    name: scene?.name ?? '',
    objects
  }
  if (layout) document.layout = layout
  if (Array.isArray(editor_config.swatches) && editor_config.swatches.length > 0) {
    document.swatches = editor_config.swatches.slice(0, 14)
  }
  return document
}
