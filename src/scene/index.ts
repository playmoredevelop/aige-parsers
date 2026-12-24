// Точка входа парсера и схемы сцены без Pinia-стора (для extension-хоста и утилит)

export { parse_layout_node } from './layout.js'
export type { DropPosition, DropTarget, LayoutNode, PanelLeaf, SplitBranch, SplitDirection } from './layout.js'

export type {
  EditorConfig,
  InsertPosition,
  SceneData,
  SceneDocument,
  SceneFieldSchema,
  SceneLoadResult,
  SceneNode,
  SceneTypeSchema
} from './types.js'

export { SCENE_OBJECT_BASE_FIELDS, BUILTIN_SCENE_TYPES } from './schema.js'

export {
  create_scene_node,
  create_scene_root,
  get_scene_field_schema,
  get_scene_fields,
  get_scene_node_type,
  get_scene_type_schema,
  list_scene_types,
  register_scene_factory,
  register_scene_type
} from './registry.js'
export type { SceneNodeFactory } from './registry.js'

export { create_empty_scene, parse_scene, serialize_scene } from './parser.js'
export { SceneFile } from './scene_file.js'
