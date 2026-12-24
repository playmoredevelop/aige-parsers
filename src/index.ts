// Публичный API пакета @playmore/aige-packages: парсер сцен, схема формата и Pinia-стор

export * from './scene/index.js'
export { create_scene_store, dispose_scene_store, use_scene_store } from './scene/store.js'
export type { SceneStore, SceneStoreDefinition, SceneStoreOptions } from './scene/store.js'
