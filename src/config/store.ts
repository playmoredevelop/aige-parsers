import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { ConfigIssue } from './resolver.js'
import {
  clone_config_value,
  create_default_project_config,
  default_config,
  get_config_schema,
  get_config_value,
  resolve_project_config,
  serialize_config_text,
  snapshot_project_config,
  update_config_value
} from './resolver.js'
import type { ConfigSchema } from './schema.js'
import type { ProjectConfig, ProjectConfigSnapshot } from './types.js'

/** Pinia-стор конфига проекта: реактивное состояние для рендерера и будущей формы */
export const use_project_config_store = defineStore('aigeProjectConfig', () => {
  const config = ref<ProjectConfig>(create_default_project_config())
  const baseline = ref<ProjectConfig>(create_default_project_config())
  const revision = ref(0)
  const issues = ref<Array<ConfigIssue>>([])

  /** Есть ли несохранённые изменения относительно загруженного/сохранённого источника */
  const is_dirty = computed(() => JSON.stringify(config.value) !== JSON.stringify(baseline.value))

  /** Применяет конфиг из файла/сообщения расширения */
  function apply_source(snapshot?: Partial<ProjectConfigSnapshot> | null, next_revision?: number): void {
    const resolved = resolve_project_config(snapshot ?? {})
    config.value = resolved
    baseline.value = clone_config_value(resolved)
    issues.value = []
    revision.value = next_revision ?? revision.value + 1
  }

  /** Псевдоним apply_source для снимков */
  function apply_snapshot(snapshot?: Partial<ProjectConfigSnapshot> | null, next_revision?: number): void {
    apply_source(snapshot, next_revision)
  }

  /** Читает значение по dot-path из текущего конфига */
  function get<T = unknown>(path: string): T | undefined {
    return get_config_value<T>(config.value, path)
  }

  /** Метаданные схемы поля по dot-path (для формы) */
  function field(path: string): ConfigSchema | undefined {
    return get_config_schema(path)
  }

  /** Нормализует и обновляет одно поле; возвращает false и заполняет issues при ошибке */
  function set(path: string, value: unknown): boolean {
    const result = update_config_value(config.value, path, value)
    if (!result.config) {
      issues.value = result.errors
      return false
    }
    config.value = result.config
    issues.value = []
    revision.value++
    return true
  }

  /** Сбрасывает всё к последнему загруженному/сохранённому снимку */
  function reset_all(): void {
    config.value = clone_config_value(baseline.value)
    issues.value = []
    revision.value++
  }

  /** Сбрасывает всё к значениям по умолчанию из схемы */
  function reset_to_defaults(): void {
    config.value = create_default_project_config()
    issues.value = []
    revision.value++
  }

  /** Сбрасывает одно поле к значению из baseline (или из defaults) */
  function reset_path(path: string): boolean {
    const value = get_config_value(baseline.value, path)
    if (value !== undefined) return set(path, value)
    const schema = get_config_schema(path)
    return schema ? set(path, default_config(schema)) : false
  }

  /** Валидирует текущий конфиг по схеме */
  function validate(): Array<ConfigIssue> {
    return issues.value
  }

  /** JSON-совместимый снимок для сохранения/передачи */
  function to_snapshot(): ProjectConfigSnapshot {
    return snapshot_project_config(config.value)
  }

  /** Текст aige.config.jsonc для сохранения */
  function serialize(): string {
    return serialize_config_text(config.value)
  }

  return {
    config,
    baseline,
    revision,
    issues,
    is_dirty,
    apply_source,
    apply_snapshot,
    get,
    field,
    set,
    reset_all,
    reset_to_defaults,
    reset_path,
    validate,
    to_snapshot,
    serialize
  }
})
