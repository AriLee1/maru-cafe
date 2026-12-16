// Menu data — prices are placeholder USD.
export type MenuItem = {
  name: string
  price: number
  note?: string
  signature?: boolean
}

export type MenuSection = {
  id: string
  title: string
  items: MenuItem[]
  /** Only shown during these months (1 = Jan … 12 = Dec). Omit = always shown. */
  months?: number[]
  note?: string
}

export const menu: MenuSection[] = [
  {
    id: 'coffee',
    title: 'Coffee',
    items: [
      { name: 'M:ARU Cream Latte', price: 6.75, note: 'Our signature — house sweet cream over a silky latte', signature: true },
      { name: 'Americano', price: 4.25 },
      { name: 'Latte', price: 5.25 },
      { name: 'Hand Drip', price: 6.0, note: 'Single origin, brewed to order' },
    ],
  },
  {
    id: 'non-coffee',
    title: 'Non-Coffee',
    items: [
      { name: 'Black Sesame Latte', price: 6.25, note: 'Roasted black sesame, nutty and smooth' },
      { name: 'Tea', price: 3.75, note: 'Ask for today’s selection' },
    ],
  },
  {
    id: 'winter',
    title: 'Winter Special',
    months: [12, 1, 2],
    note: 'Bungeoppang — warm fish-shaped pastry, fresh off the iron',
    items: [
      { name: 'Bungeoppang · Custard', price: 3.5 },
      { name: 'Bungeoppang · Chocolate', price: 3.5 },
      { name: 'Bungeoppang · Red Bean', price: 3.5 },
    ],
  },
  {
    id: 'summer',
    title: 'Summer Special',
    months: [6, 7, 8],
    note: 'Bingsu — snowy shaved milk ice',
    items: [
      { name: 'Red Bean Bingsu', price: 13.0 },
      { name: 'Fresh Strawberry Bingsu', price: 15.0 },
      { name: 'Fresh Mango Bingsu', price: 16.0 },
    ],
  },
  {
    id: 'bagels',
    title: 'Bagels',
    items: [
      { name: 'Plain', price: 3.25 },
      { name: 'Sesame', price: 3.5 },
      { name: 'Everything', price: 3.5 },
      { name: 'Salt Butter', price: 4.25 },
      { name: 'Blueberry', price: 3.75 },
    ],
  },
  {
    id: 'cream-cheese',
    title: 'Cream Cheese',
    note: 'Add to any bagel',
    items: [
      { name: 'Plain', price: 1.75 },
      { name: 'Scallion', price: 2.5 },
      { name: 'Honey Walnut', price: 2.5 },
      { name: 'Bacon Chive', price: 2.75 },
    ],
  },
  {
    id: 'sandwiches',
    title: 'Bagel Sandwiches',
    items: [
      { name: 'Bulgogi', price: 13.5, note: 'Soy-marinated beef, crisp greens' },
      { name: 'Jambon-Beurre', price: 11.5, note: 'Ham and French butter' },
      { name: 'Salmon Cream Cheese', price: 13.0 },
      { name: 'Egg Mayo', price: 9.5 },
      { name: 'BLT', price: 11.0 },
    ],
  },
]

/** Sections visible this month (seasonal sections switch automatically). */
export function visibleMenu(date = new Date()): MenuSection[] {
  const month = date.getMonth() + 1
  return menu.filter((s) => !s.months || s.months.includes(month))
}

export const formatPrice = (n: number) => `$${n.toFixed(2)}`
