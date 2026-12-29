import { menu } from '../../data/menu'

/** Kinds of topping the scene knows how to draw (one InstancedMesh each). */
export type ToppingKind = 'whiteSesame' | 'blackSesame' | 'onion' | 'garlic' | 'salt' | 'blueberry'

export type FlavorLook = {
  /** Dough colors (sRGB hex): amber crown on top, pale cream on the lower sides and bottom. */
  top: string
  side: string
  /** Clearcoat strength on the glossy crust (0–1). */
  gloss: number
  /** Fruit streaks marbled through the dough (sRGB hex), e.g. blueberry. */
  streak?: string
  toppings: Partial<Record<ToppingKind, number>> // kind → how many
}

// Food colors for the 3D dough, not brand colors. New York style: puffed up and very glossy.
const looks: Record<string, FlavorLook> = {
  Plain: { top: '#b8742a', side: '#ecd5a2', gloss: 1, toppings: {} },
  Sesame: { top: '#b06c26', side: '#ead3a0', gloss: 0.95, toppings: { whiteSesame: 1000 } },
  Everything: {
    top: '#ad6924',
    side: '#e9d2a0',
    gloss: 0.9,
    toppings: { whiteSesame: 700, blackSesame: 350, onion: 110, garlic: 70, salt: 90 },
  },
  'Salt Butter': { top: '#bc7a30', side: '#eed8a6', gloss: 1, toppings: { salt: 45 } },
  // pale lavender-cream dough, a few dark berries half sunk into it
  Blueberry: { top: '#a3735f', side: '#e4d3d9', gloss: 0.95, streak: '#7a5a86', toppings: { blueberry: 30 } },
}

/** Bagel flavors, in menu order, straight from the cafe menu (src/data/menu.ts). */
export const flavors: string[] = menu.find((s) => s.id === 'bagels')?.items.map((i) => i.name) ?? ['Plain']

/** The look for a menu name; a new flavor on the menu falls back to Plain until it gets its own. */
export const lookFor = (name: string): FlavorLook => looks[name] ?? looks.Plain
