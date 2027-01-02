import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { PROJECT_CONFIG_FILENAME, parse_jsonc } from './jsonc.js'
import { resolve_project_config } from './resolver.js'
import type { ProjectConfig } from './types.js'

/** Путь к файлу конфига в корне проекта */
export function project_config_path(root: string): string {
  return resolve(root, PROJECT_CONFIG_FILENAME)
}

/** Проверяет, что путь указывает на файл конфига проекта */
export function is_project_config_file(path: string): boolean {
  return path.replace(/\\/g, '/').split('/').pop() === PROJECT_CONFIG_FILENAME
}

/** Читает и нормализует aige.config.jsonc из корня проекта */
export async function read_project_config(root: string): Promise<ProjectConfig> {
  const file = project_config_path(root)
  let text: string
  try {
    text = await readFile(file, 'utf8')
  } catch {
    throw new Error(`Не найден ${PROJECT_CONFIG_FILENAME} в корне проекта: ${root}`)
  }
  const parsed = parse_jsonc(text)
  if (parsed.errors.length > 0) {
    const details = parsed.errors
      .map(error => `${error.message} (offset ${error.offset})`)
      .join('; ')
    throw new Error(`ошибка разбора ${PROJECT_CONFIG_FILENAME}: ${details}`)
  }
  if (!parsed.value || typeof parsed.value !== 'object' || Array.isArray(parsed.value)) {
    throw new Error(`ошибка разбора ${PROJECT_CONFIG_FILENAME}: корень должен быть объектом`)
  }
  return resolve_project_config(parsed.value)
}

/** Читает конфиг, если он есть; при отсутствии файла возвращает null */
export async function try_read_project_config(root: string): Promise<ProjectConfig | null> {
  try {
    return await read_project_config(root)
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code?: unknown }).code === 'ENOENT') return null
    if (error instanceof Error && /^Не найден /.test(error.message)) return null
    throw error
  }
}
