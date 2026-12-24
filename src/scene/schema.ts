import type { SceneFieldSchema, SceneTypeSchema } from './types.js'

// Базовые поля, которые есть у любого объекта сцены
const SCENE_OBJECT_FIELDS: Record<string, SceneFieldSchema> = {
  id: {
    key: 'id',
    label: 'ID',
    description: 'Уникальный идентификатор объекта внутри сцены. Используется для выбора, истории изменений и связей между объектами.',
    kind: 'string',
    default: '',
    hidden: true
  },
  name: {
    key: 'name',
    label: 'Name',
    description: 'Отображаемое имя объекта в дереве сцены и инспекторе свойств.',
    kind: 'string',
    default: ''
  },
  x: {
    key: 'x',
    label: 'X',
    description: 'Координата X объекта в локальном пространстве родителя (в единицах сцены).',
    kind: 'number',
    default: 0
  },
  y: {
    key: 'y',
    label: 'Y',
    description: 'Координата Y объекта в локальном пространстве родителя (в единицах сцены).',
    kind: 'number',
    default: 0
  },
  rotation: {
    key: 'rotation',
    label: 'Rotation',
    description: 'Поворот объекта вокруг точки привязки в градусах.',
    kind: 'number',
    default: 0
  },
  scaleX: {
    key: 'scaleX',
    label: 'Scale X',
    description: 'Масштаб объекта по горизонтали. 1 — исходный размер.',
    kind: 'number',
    default: 1,
    step: 0.1
  },
  scaleY: {
    key: 'scaleY',
    label: 'Scale Y',
    description: 'Масштаб объекта по вертикали. 1 — исходный размер.',
    kind: 'number',
    default: 1,
    step: 0.1
  },
  pivotX: {
    key: 'pivotX',
    label: 'Pivot X',
    description: 'Смещение точки привязки (pivot) по горизонтали в локальных координатах объекта.',
    kind: 'number',
    default: 0,
    step: 0.5
  },
  pivotY: {
    key: 'pivotY',
    label: 'Pivot Y',
    description: 'Смещение точки привязки (pivot) по вертикали в локальных координатах объекта.',
    kind: 'number',
    default: 0,
    step: 0.5
  },
  visible: {
    key: 'visible',
    label: 'Visible',
    description: 'Флаг видимости объекта и его дочерних объектов на сцене.',
    kind: 'boolean',
    default: true
  },
  children: {
    key: 'children',
    label: 'Children',
    description: 'Дочерние объекты, координаты которых заданы в локальном пространстве этого объекта.',
    kind: 'children',
    default: [],
    hidden: true
  }
}

// Поля корня сцены
const SCENE_ROOT_FIELDS: Record<string, SceneFieldSchema> = {
  version: {
    key: 'version',
    label: 'Version',
    description: 'Версия формата файла сцены.',
    kind: 'number',
    default: 1,
    readonly: true
  },
  name: {
    key: 'name',
    label: 'Name',
    description: 'Имя сцены (совпадает с именем файла по умолчанию и показывается в заголовке вкладки).',
    kind: 'string',
    default: ''
  },
  layout: {
    key: 'layout',
    label: 'Layout',
    description: 'Раскладка панелей редактора (dock-дерево), не влияет на игровые данные сцены.',
    kind: 'layout',
    hidden: true
  },
  objects: {
    key: 'objects',
    label: 'Objects',
    description: 'Корневые объекты сцены.',
    kind: 'children',
    default: [],
    hidden: true
  }
}

// Встроенные типы объектов сцены
export const BUILTIN_SCENE_TYPES: SceneTypeSchema[] = [
  {
    key: 'SceneObject',
    label: 'Scene Object',
    description: 'Базовый тип для всех объектов сцены: содержит трансформацию, видимость и дочерние объекты.',
    fields: SCENE_OBJECT_FIELDS
  },
  {
    key: 'SceneContainer',
    label: 'Container',
    description: 'Контейнер: визуальный объект, группирующий дочерние объекты в собственной системе координат.',
    parent: 'SceneObject',
    fields: {}
  },
  {
    key: 'SceneRect',
    label: 'Rectangle',
    description: 'Прямоугольник с цветной заливкой (размеры фиксированы рендерером).',
    parent: 'SceneObject',
    fields: {
      color: {
        key: 'color',
        label: 'Color',
        description: 'Цвет заливки прямоугольника в формате #rrggbb или #rgb.',
        kind: 'color',
        default: '#4f8cff'
      }
    }
  },
  {
    key: 'SceneCircle',
    label: 'Circle',
    description: 'Круг с цветной заливкой (радиус фиксирован рендерером).',
    parent: 'SceneObject',
    fields: {
      color: {
        key: 'color',
        label: 'Color',
        description: 'Цвет заливки круга в формате #rrggbb или #rgb.',
        kind: 'color',
        default: '#4f8cff'
      }
    }
  },
  {
    key: 'SceneSprite',
    label: 'Sprite',
    description: 'Спрайт: объект с изображением.',
    parent: 'SceneObject',
    fields: {
      image: {
        key: 'image',
        label: 'Image',
        description: 'Путь к файлу изображения относительно файла .scene.',
        kind: 'image',
        default: ''
      }
    }
  },
  {
    key: 'Scene',
    label: 'Scene',
    description: 'Корневой документ сцены: метаданные, список корневых объектов и раскладка редактора.',
    fields: SCENE_ROOT_FIELDS
  }
]

// Описание базовых полей объекта (для сторонних потребителей схемы)
export const SCENE_OBJECT_BASE_FIELDS: Readonly<Record<string, SceneFieldSchema>> = SCENE_OBJECT_FIELDS
