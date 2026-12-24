import type { LayoutNode } from './layout.js'
import { parse_scene, serialize_scene } from './parser.js'
import type { SceneDocument } from './types.js'

// Сущность файла сцены: принимает конфиг сцены для сохранения и загружает текст .scene
export class SceneFile {
  constructor(readonly fileName: string) {}

  // Загружает сцену из текста файла (при ошибке вернёт пустую сцену с именем файла)
  load(text: string): SceneDocument {
    return parse_scene(text, this.fileName)
  }

  /** @ai TODO: для гигантских сцен обновлять буфер инкрементально (минимальный diff-диапазон текста вместо замены всего документа) */
  // Сохраняет конфиг сцены в текст файла; layout можно передать явно
  save(config: SceneDocument, layout?: LayoutNode): string {
    return serialize_scene(config, layout)
  }
}
