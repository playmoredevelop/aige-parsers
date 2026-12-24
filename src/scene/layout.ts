// Общие типы layout-дерева dock-системы: хранятся в файле сцены (.scene)
// и используются и расширением, и webview-редактором

export type SplitDirection = 'row' | 'column'

// Панель — лист дерева, ссылается на тип из реестра панелей
export interface PanelLeaf {
  kind: 'leaf'
  id: string
  type: string
  title: string
}

// Сплит — ветка дерева: ряд (row) или столбец (column) из N детей.
// Веса childrenWeights задают доли детей; сплиттер между i и i+1
// перераспределяет вес только между этими двумя детьми
export interface SplitBranch {
  kind: 'branch'
  id: string
  direction: SplitDirection
  children: LayoutNode[]
  childrenWeights: number[]
}

export type LayoutNode = PanelLeaf | SplitBranch

// Позиция броска: край целевой панели или граница вкладки
export type DropPosition = 'left' | 'right' | 'top' | 'bottom'

// Цель броска:
// panel — край панели (панель встаёт соседом, слот цели делится)
// workspace — граница вкладки (панель занимает весь край, не делится с соседями)
export type DropTarget =
  | { kind: 'panel'; leafId: string; position: DropPosition }
  | { kind: 'workspace'; edge: DropPosition }

// Восстанавливает дерево из JSON с валидацией; невалидное (в т.ч. старые
// форматы) отбрасывается — вернётся null
export function parse_layout_node(value: unknown): LayoutNode | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Record<string, unknown>
  if (v.kind === 'leaf' && typeof v.id === 'string' && typeof v.type === 'string' && typeof v.title === 'string') {
    return { kind: 'leaf', id: v.id, type: v.type, title: v.title }
  }
  if (
    v.kind === 'branch' &&
    typeof v.id === 'string' &&
    (v.direction === 'row' || v.direction === 'column') &&
    Array.isArray(v.children) &&
    v.children.length >= 2 &&
    Array.isArray(v.childrenWeights) &&
    v.childrenWeights.length === v.children.length &&
    v.childrenWeights.every((w) => typeof w === 'number' && w > 0)
  ) {
    const children = v.children.map(parse_layout_node)
    if (children.every((c) => c !== null)) {
      return {
        kind: 'branch',
        id: v.id,
        direction: v.direction,
        children: children as LayoutNode[],
        childrenWeights: v.childrenWeights as number[]
      }
    }
  }
  return null
}
