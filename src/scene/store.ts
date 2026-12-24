import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { SceneFile } from './scene_file.js'
import { combine_scene_document, find_object, split_scene_document } from './store_helpers.js'
import type { EditorConfig, SceneData, SceneDocument, SceneNode } from './types.js'

// Параметры создания стора экземпляра сцены
export interface SceneStoreOptions {
  id: string
  source?: string
}

// Создаёт определение setup-стора для конкретного экземпляра сцены.
// Один и тот же файл .scene может быть загружен в несколько независимых сторов
export function create_scene_store(options: SceneStoreOptions) {
  return defineStore(`scene:${options.id}`, () => {
    // @ai Данные сцены: version и name (без объектов и конфига редактора)
    const scene = ref<SceneData | null>(null)
    // @ai Дерево объектов сцены (единственный источник данных объектов)
    const objects = ref<SceneNode[]>([])
    // @ai Конфиг редактора: раскладка панелей и прочие редакторские данные
    const editor_config = ref<EditorConfig>({})

    /** @ai Возвращает данные сцены или null, если сцена не загружена */
    function get_scene(): SceneData | null {
      return scene.value
    }

    /** @ai Обновляет поля данных сцены патчем */
    function update_scene(patch: Partial<SceneData>): void {
      if (!scene.value) return
      Object.assign(scene.value, patch)
    }

    /** @ai Возвращает корневые объекты сцены */
    function get_objects(): SceneNode[] {
      return objects.value
    }

    /** @ai Находит объект по id во всём дереве (или null) */
    function get_object(id: string): SceneNode | null {
      return find_object(objects.value, id)
    }

    /** @ai Заменяет дерево объектов целиком (для внешнего кода, например переноса) */
    function update_objects(next_objects: SceneNode[]): void {
      objects.value = next_objects
    }

    /** @ai Обновляет поля объекта по id патчем */
    function update_object(id: string, patch: Record<string, unknown>): void {
      const object = find_object(objects.value, id)
      if (!object) return
      Object.assign(object, patch)
    }

    /** @ai Возвращает конфиг редактора */
    function get_editor_config(): EditorConfig {
      return editor_config.value
    }

    /** @ai Обновляет поля конфига редактора патчем */
    function update_editor_config(patch: Partial<EditorConfig>): void {
      Object.assign(editor_config.value, patch)
    }

    /** @ai Загружает сцену из готового конфига (данные + объекты + конфиг редактора) */
    function load_scene(config: SceneDocument): void {
      const parts = split_scene_document(config)
      scene.value = parts.scene
      objects.value = parts.objects
      editor_config.value = parts.editor_config
    }

    /** @ai Загружает сцену из текста .scene через SceneFile */
    function load_text(text: string): void {
      const file = new SceneFile(options.source ?? options.id)
      load_scene(file.load(text))
    }

    /** @ai Сохраняет сцену в текст .scene через SceneFile */
    function save_text(layout?: SceneDocument['layout']): string {
      if (!scene.value) return ''
      const file = new SceneFile(options.source ?? options.id)
      const config = combine_scene_document(scene.value, objects.value, editor_config.value, layout)
      return file.save(config)
    }

    return {
      /** @ai Уникальный id экземпляра сцены (ключ стора и ссылок между сценами) */
      id: computed(() => options.id),
      /** @ai Путь/имя файла .scene, из которого создан экземпляр (для отладки) */
      source: computed(() => options.source ?? null),
      /** @ai Данные сцены: version и name */
      scene,
      /** @ai Дерево объектов сцены */
      objects,
      /** @ai Конфиг редактора: раскладка панелей и прочие редакторские данные */
      editor_config,

      /** @ai Возвращает данные сцены или null, если сцена не загружена */
      get_scene,
      /** @ai Обновляет поля данных сцены патчем */
      update_scene,
      /** @ai Возвращает корневые объекты сцены */
      get_objects,
      /** @ai Находит объект по id во всём дереве (или null) */
      get_object,
      /** @ai Заменяет дерево объектов целиком (для внешнего кода, например переноса) */
      update_objects,
      /** @ai Обновляет поля объекта по id патчем */
      update_object,
      /** @ai Возвращает конфиг редактора */
      get_editor_config,
      /** @ai Обновляет поля конфига редактора патчем */
      update_editor_config,
      /** @ai Загружает сцену из готового конфига (данные + объекты + конфиг редактора) */
      load_scene,
      /** @ai Загружает сцену из текста .scene через SceneFile */
      load_text,
      /** @ai Сохраняет сцену в текст .scene через SceneFile */
      save_text
    }
  })
}

export type SceneStoreDefinition = ReturnType<typeof create_scene_store>
export type SceneStore = ReturnType<SceneStoreDefinition>

// Определения сторов кэшируются по instance_id, чтобы один id давал один стор
const definitions = new Map<string, SceneStoreDefinition>()

// Возвращает (создаёт при необходимости) определение стора для экземпляра сцены
function definition_for(instance_id: string): SceneStoreDefinition {
  let definition = definitions.get(instance_id)
  if (!definition) {
    definition = create_scene_store({ id: instance_id })
    definitions.set(instance_id, definition)
  }
  return definition
}

// Получает стор экземпляра сцены по его уникальному instance_id
export function use_scene_store(instance_id: string): SceneStore {
  return definition_for(instance_id)()
}

// Освобождает стор экземпляра сцены и удаляет его определение из кэша
export function dispose_scene_store(instance_id: string): void {
  const definition = definitions.get(instance_id)
  if (!definition) return
  definition().$dispose()
  definitions.delete(instance_id)
}
