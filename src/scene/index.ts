// Точка входа парсера и схемы сцены без Pinia-стора (для extension-хоста и утилит)

export { parse_layout_node } from './layout.js'
export type { DropPosition, DropTarget, LayoutNode, PanelLeaf, SplitBranch, SplitDirection } from './layout.js'

export type {
  EditorConfig,
  InsertPosition,
  SceneData,
  SceneDocument,
  SceneHierarchy,
  SceneHierarchyNode,
  SceneObjectData,
  ViewportCamera
} from './types.js'

export { create_empty_scene, parse_scene, parse_viewport_camera, serialize_scene } from './parser.js'
export { SceneFile } from './scene_file.js'
