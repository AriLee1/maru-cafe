import { menu } from '../../data/menu'

/** Kinds of topping the scene knows how to draw (one InstancedMesh each). */
export type ToppingKind = 'whiteSesame' | 'blackSesame' | 'onion' | 'salt' | 'blueberry'

export type FlavorLook = {
  /** Dough colors (sRGB hex): crust on top, pale cream on the sides and bottom. */
  top: string
  side: string
  /** Clearcoat strength on the top crust (0–1). */
  gloss: number
  toppings: Partial<Record<ToppingKind, number>> // kind → how many
}

// These are food colors for the 3D dough, not brand colors.
const looks: Record<string, FlavorLook> = {
  Plain: { top: '#9c5a24', side: '#efd6a6', gloss: 0.3, toppings: {} },
  Sesame: { top: '#985623', side: '#ecd3a2', gloss: 0.3, toppings: { whiteSesame: 900 } },
  Everything: {
    top: '#93531f',
    side: '#ead0a0',
    gloss: 0.3,
    toppings: { whiteSesame: 380, blackSesame: 300, onion: 80, salt: 90 },
  },
  Blueberry: { top: '#7b5a5c', side: '#d8c7c3', gloss: 0.3, toppings: { blueberry: 90 } },
  'Salt Butter': { top: '#a9662b', side: '#f0d9a9', gloss: 0.85, toppings: { salt: 110 } },
}

/** Bagel flavors, in menu order, straight from the cafe menu (src/data/menu.ts). */
export const flavors: string[] = menu.find((s) => s.id === 'bagels')?.items.map((i) => i.name) ?? ['Plain']

/** The look for a menu name; a new flavor on the menu falls back to Plain until it gets its own. */
export const lookFor = (name: string): FlavorLook => looks[name] ?? looks.Plain
