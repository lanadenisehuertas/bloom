import { useState } from 'react'
import { Check } from 'lucide-react'
import { Recipe } from '../../data/recipes'
import { generateGroceryList } from '../../domain/groceryList'
import { Card } from '../../components/Card'
import { Tone, TONE_MUTED } from '../../components/tones'

const CATEGORY_LABELS: Record<string, string> = {
  protein: 'Protein', produce: 'Produce', grain: 'Grains', dairy: 'Dairy', pantry: 'Pantry',
}

/** One block colour per aisle, so the list reads as colour-coded sections. */
const CATEGORY_TONES: Record<string, Tone> = {
  protein: 'coral', produce: 'mint', grain: 'sun', dairy: 'sky', pantry: 'lilac',
}

export function GroceryList({ recipes }: { recipes: Recipe[] }) {
  const list = generateGroceryList(recipes)
  // Ticked items, so the list works in the shop: tap what's in the basket.
  const [got, setGot] = useState<Set<string>>(new Set())
  const toggle = (key: string) =>
    setGot((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  const hasAnyItems = Object.values(list).some((items) => items.length > 0)
  return (
    <div className="space-y-4">
      {!hasAnyItems && (
        <Card tone="cream">
          <p className="text-[15px] font-medium leading-snug text-ink-500">
            No meals selected yet — go back and tap a few meals to build your list.
          </p>
        </Card>
      )}
      {Object.entries(list)
        .filter(([, items]) => items.length > 0)
        .map(([category, items]) => {
          const tone = CATEGORY_TONES[category] ?? 'white'
          return (
            <Card key={category} tone={tone}>
              <h3 className="font-display text-lg font-bold">{CATEGORY_LABELS[category]}</h3>
              <ul className="mt-2">
                {items.map((item) => {
                  const key = `${category}:${item.name}`
                  const done = got.has(key)
                  return (
                    <li key={item.name}>
                      <label className="flex min-h-[48px] cursor-pointer items-center gap-3">
                        <input type="checkbox" className="sr-only" checked={done} onChange={() => toggle(key)} />
                        <span
                          aria-hidden="true"
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-ink-900 ${
                            done ? 'bg-ink-900 text-white' : ''
                          }`}
                        >
                          {done && <Check size={14} strokeWidth={3} />}
                        </span>
                        <span className={`flex-1 font-body text-[15px] font-medium leading-snug ${done ? 'line-through opacity-60' : ''}`}>
                          {item.name}
                        </span>
                        <span className={`numerals shrink-0 text-label font-bold ${TONE_MUTED[tone]}`}>
                          {item.qty}
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </Card>
          )
        })}
    </div>
  )
}
