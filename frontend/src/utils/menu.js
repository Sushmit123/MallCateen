export const CATEGORY_LABELS = {
  CHAI: 'Chai',
  COFFEE: 'Coffee',
  SNACKS: 'Snacks',
  LUNCH: 'Lunch Thali',
  COLD_DRINKS: 'Cold Drinks',
}

export const CATEGORY_COLORS = {
  CHAI: 'var(--chart-chai)',
  COFFEE: 'var(--chart-coffee)',
  SNACKS: 'var(--chart-snacks)',
  LUNCH: 'var(--chart-lunch)',
  COLD_DRINKS: 'var(--chart-cold)',
}

const CATEGORY_ART = {
  CHAI: 'chai-mug',
  COFFEE: 'coffee-paper',
  SNACKS: 'snacks',
  LUNCH: 'thali-round',
  COLD_DRINKS: 'cold-drink',
}

/** Icons the admin can pick for a menu item (menu_items.icon_key) */
export const ICON_KEYS = [
  'masala-chai', 'chai-mug', 'no-sugar-chai', 'filter-coffee', 'coffee-paper', 'coffee-cup',
  'samosa', 'snacks', 'poha', 'thali', 'thali-round', 'cold-drink',
]

/** Chai and coffee share one tab in the menu */
export const MENU_GROUPS = [
  { key: 'hot', label: 'Chai & Coffee', art: 'chai-cup', categories: ['CHAI', 'COFFEE'] },
  { key: 'snacks', label: 'Snacks', art: 'snacks', categories: ['SNACKS'] },
  { key: 'lunch', label: 'Lunch Thali', art: 'thali-round', categories: ['LUNCH'] },
  { key: 'cold', label: 'Cold Drinks', art: 'cold-drink', categories: ['COLD_DRINKS'] },
]

export const art = (name) => `/art/${name}.webp`

export const itemArt = (item) =>
  art(ICON_KEYS.includes(item.icon_key) ? item.icon_key : (CATEGORY_ART[item.category] ?? 'chai-mug'))

export const categoryArt = (category) => art(CATEGORY_ART[category])

export function filterMenu(menu, groupKey, search) {
  const group = MENU_GROUPS.find((g) => g.key === groupKey)
  const term = search.trim().toLowerCase()
  return menu.filter(
    (item) =>
      (!group || group.categories.includes(item.category)) &&
      (!term || `${item.name} ${item.description ?? ''} ${item.category}`.toLowerCase().includes(term)),
  )
}
