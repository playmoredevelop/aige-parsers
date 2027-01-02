import { parse_jsonc, serialize_jsonc, type ConfigParseError } from './jsonc.js'
import { project_config_schema, type ConfigArraySchema, type ConfigSchema } from './schema.js'
import type { ProjectConfig, ProjectConfigSnapshot } from './types.js'

export interface ConfigIssue {
  path: string
  message: string
}

export interface UpdateConfigResult {
  config: ProjectConfig | null
  errors: Array<ConfigIssue>
}

const HEX_COLOR_RE = /^#?(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i

function is_plain_object(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

/** Глубоко клонирует JSON-совместимое значение */
export function clone_config_value<T>(value: T): T {
  if (Array.isArray(value)) return value.map(item => clone_config_value(item)) as unknown as T
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      result[key] = clone_config_value(item)
    }
    return result as T
  }
  return value
}

/** Значения по умолчанию из произвольной схемы */
export function default_config(schema: ConfigSchema = project_config_schema): unknown {
  switch (schema.kind) {
    case 'section': {
      const result: Record<string, unknown> = {}
      for (const [key, field] of Object.entries(schema.fields)) {
        result[key] = default_config(field)
      }
      return result
    }
    case 'tuple':
    case 'array':
    case 'record':
      return clone_config_value(schema.default)
    default:
      return schema.default
  }
}

/** Применяет значение по умолчанию из схемы в виде typed-конфига */
export function create_default_project_config(): ProjectConfig {
  return default_config(project_config_schema) as ProjectConfig
}

function normalize_number(
  schema: { min?: number; max?: number; integer?: boolean; positive?: boolean },
  raw: unknown,
  fallback: number
): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback
  let value = schema.integer ? Math.floor(raw) : raw
  if (schema.positive && value <= 0) return fallback
  if (schema.min !== undefined && value < schema.min) value = schema.min
  if (schema.max !== undefined && value > schema.max) value = schema.max
  return value
}

/** Нормализует и валидно приводит произвольное значение по схеме поля */
export function resolve_config_value(schema: ConfigSchema, raw: unknown): unknown {
  switch (schema.kind) {
    case 'section': {
      const source = is_plain_object(raw) ? raw : {}
      const result: Record<string, unknown> = {}
      for (const [key, field] of Object.entries(schema.fields)) {
        result[key] = resolve_config_value(field, source[key])
      }
      return result
    }
    case 'string': {
      if (typeof raw !== 'string') return schema.default
      const value = schema.trim ? raw.trim() : raw
      if (!schema.allow_empty && value.trim() === '') return schema.default
      return value
    }
    case 'number':
      return normalize_number(schema, raw, schema.default)
    case 'boolean':
      return typeof raw === 'boolean' ? raw : schema.default
    case 'color': {
      if (typeof raw !== 'string') return schema.default
      const value = raw.trim()
      if (value === '') return schema.allow_empty ? '' : schema.default
      return HEX_COLOR_RE.test(value) ? value : schema.default
    }
    case 'tuple': {
      if (!Array.isArray(raw) || raw.length !== schema.length) return clone_config_value(schema.default)
      const values = raw.map(item => normalize_number(schema, item, Number.NaN))
      if (values.some(value => Number.isNaN(value))) return clone_config_value(schema.default)
      return values
    }
    case 'record': {
      if (!is_plain_object(raw)) return clone_config_value(schema.default)
      const result: Record<string, unknown> = {}
      for (const [key, value] of Object.entries(raw)) {
        result[key] = resolve_config_value(schema.value, value)
      }
      return result
    }
    case 'array': {
      if (!Array.isArray(raw)) return clone_config_value(schema.default)
      const resolved = raw
        .map((item, index) => resolve_config_value(schema.item, item))
        .filter((item, index) => schema.filter ? schema.filter(item, index) : true)
      return resolved
    }
  }
}

/** Собирает ошибки структуры/типов/границ исходного сырого значения по схеме */
export function validate_config_value(schema: ConfigSchema, raw: unknown, path = ''): Array<ConfigIssue> {
  if (raw === undefined) return []
  const issues: Array<ConfigIssue> = []
  const at = (key: string | number): string => path ? `${path}.${String(key)}` : String(key)
  switch (schema.kind) {
    case 'section': {
      if (!is_plain_object(raw)) {
        issues.push({ path, message: 'ожидается объект' })
        return issues
      }
      for (const [key, field] of Object.entries(schema.fields)) {
        issues.push(...validate_config_value(field, raw[key], at(key)))
      }
      return issues
    }
    case 'string': {
      if (typeof raw !== 'string') {
        issues.push({ path, message: 'ожидается строка' })
        return issues
      }
      if (!schema.allow_empty && raw.trim() === '') issues.push({ path, message: 'пустая строка недопустима' })
      return issues
    }
    case 'number': {
      if (typeof raw !== 'number' || !Number.isFinite(raw)) {
        issues.push({ path, message: 'ожидается число' })
        return issues
      }
      if (schema.integer && !Number.isInteger(raw)) issues.push({ path, message: 'ожидается целое число' })
      if (schema.positive && raw <= 0) issues.push({ path, message: 'ожидается число больше 0' })
      if (schema.min !== undefined && raw < schema.min) issues.push({ path, message: `минимум ${schema.min}` })
      if (schema.max !== undefined && raw > schema.max) issues.push({ path, message: `максимум ${schema.max}` })
      return issues
    }
    case 'boolean':
      if (typeof raw !== 'boolean') issues.push({ path, message: 'ожидается boolean' })
      return issues
    case 'color': {
      if (typeof raw !== 'string') {
        issues.push({ path, message: 'ожидается строка цвета' })
        return issues
      }
      const value = raw.trim()
      if (value === '') {
        if (!schema.allow_empty) issues.push({ path, message: 'цвет обязателен' })
        return issues
      }
      if (!HEX_COLOR_RE.test(value)) issues.push({ path, message: 'ожидается hex-цвет' })
      return issues
    }
    case 'tuple': {
      if (!Array.isArray(raw)) {
        issues.push({ path, message: 'ожидается массив чисел' })
        return issues
      }
      if (raw.length !== schema.length) {
        issues.push({ path, message: `ожидается ${schema.length} значений` })
        return issues
      }
      raw.forEach((item, index) => {
        if (typeof item !== 'number' || !Number.isFinite(item)) {
          issues.push({ path: at(index), message: 'ожидается число' })
          return
        }
        if (schema.integer && !Number.isInteger(item)) issues.push({ path: at(index), message: 'ожидается целое число' })
        if (schema.positive && item <= 0) issues.push({ path: at(index), message: 'ожидается число больше 0' })
        if (schema.min !== undefined && item < schema.min) issues.push({ path: at(index), message: `минимум ${schema.min}` })
        if (schema.max !== undefined && item > schema.max) issues.push({ path: at(index), message: `максимум ${schema.max}` })
      })
      return issues
    }
    case 'record': {
      if (!is_plain_object(raw)) {
        issues.push({ path, message: 'ожидается объект' })
        return issues
      }
      for (const [key, value] of Object.entries(raw)) {
        issues.push(...validate_config_value(schema.value, value, at(key)))
      }
      return issues
    }
    case 'array': {
      if (!Array.isArray(raw)) {
        issues.push({ path, message: 'ожидается массив' })
        return issues
      }
      raw.forEach((item, index) => {
        issues.push(...validate_config_value((schema as ConfigArraySchema).item, item, at(index)))
      })
      return issues
    }
  }
}

/** Находит схему поля по dot-path */
export function get_config_schema(path: string, schema: ConfigSchema = project_config_schema): ConfigSchema | undefined {
  if (!path) return schema
  let current: ConfigSchema = schema
  for (const key of path.split('.')) {
    if (current.kind !== 'section') return undefined
    const next = current.fields[key]
    if (!next) return undefined
    current = next
  }
  return current
}

/** Читает значение по dot-path из объекта конфига */
export function get_config_value<T = unknown>(config: object, path: string): T | undefined {
  if (!path) return config as unknown as T
  let current: unknown = config
  for (const key of path.split('.')) {
    if (!current || typeof current !== 'object') return undefined
    if (!(key in (current as Record<string, unknown>))) return undefined
    current = (current as Record<string, unknown>)[key]
  }
  return current as T
}

/** Иммутабельно записывает значение по dot-path */
export function set_config_value<T extends object>(config: T, path: string, value: unknown): T {
  if (!path) return clone_config_value(value) as T
  let has_array_index = false
  const keys = path.split('.')
  const clone = clone_config_value(config) as unknown
  let cursor = clone as Record<string, unknown>
  for (let index = 0; index < keys.length - 1; index++) {
    const key = keys[index] as string
    const next = cursor[key]
    if (!next || typeof next !== 'object') {
      cursor[key] = /^\d+$/.test(keys[index + 1] as string) ? [] : {}
      if (Array.isArray(cursor[key])) has_array_index = true
    } else if (Array.isArray(next)) {
      has_array_index = true
    }
    cursor = cursor[key] as Record<string, unknown>
  }
  const last = keys[keys.length - 1] as string
  if (has_array_index && Array.isArray(cursor)) {
    (cursor as Array<unknown>)[Number(last)] = value
  } else {
    cursor[last] = value
  }
  return clone as T
}

/** Разрешает и нормализует пользовательский конфиг с подстановкой defaults */
export function resolve_project_config(raw: unknown = {}): ProjectConfig {
  return resolve_config_value(project_config_schema, raw) as ProjectConfig
}

/** JSON-совместимый снимок конфига для передачи между процессами */
export function snapshot_project_config(config: ProjectConfig): ProjectConfigSnapshot {
  return clone_config_value(config)
}

/** Проверяет сырой конфиг по схеме и возвращает ошибки по путям */
export function validate_project_config(raw: unknown): Array<ConfigIssue> {
  return validate_config_value(project_config_schema, raw)
}

/** Нормализует и иммутабельно обновляет одно поле конфига */
export function update_config_value(config: ProjectConfig, path: string, value: unknown): UpdateConfigResult {
  const field = get_config_schema(path)
  if (!field) return { config: null, errors: [{ path, message: 'неизвестное поле конфига' }] }
  const errors = validate_config_value(field, value, path)
  if (errors.length > 0) return { config: null, errors }
  const normalized = resolve_config_value(field, value)
  return { config: set_config_value(config, path, normalized), errors: [] }
}

export interface ParsedProjectConfig {
  config: ProjectConfig
  errors: Array<ConfigParseError>
}

/** Парсит JSONC-текст конфига и нормализует его по схеме */
export function parse_project_config_text(text: string): ParsedProjectConfig {
  const parsed = parse_jsonc(text)
  const errors = [...parsed.errors]
  if (!is_plain_object(parsed.value) && errors.length === 0) {
    errors.push({ message: 'корень конфига должен быть объектом', offset: 0, line: 1, column: 1 })
  }
  return {
    config: resolve_project_config(parsed.value),
    errors
  }
}

/** Сериализует конфиг в JSONC-текст */
export function serialize_config_text(config: ProjectConfig): string {
  return serialize_jsonc(snapshot_project_config(config))
}
