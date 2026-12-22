import { ReactNode, useState } from 'react'
import { Check } from 'lucide-react'
import { getFoodById } from '../../data/foods'
import { RECIPES } from '../../data/recipes'
import { resolveServingTotals } from '../../domain/calories'
import { generateGroceryList } from '../../domain/groceryList'
import { useCountUp } from '../../hooks/useCountUp'

const SOY = '#7A3E22'
const CRUST = '#D9924E'

/** A bowl seen from the side; what is in it sits on top of the rim. */
function Bowl({ fill, broth, children }: { fill: string; broth: string; children: ReactNode }) {
  return (
    <>
      <path d="M12 46H108C108 76 88 92 60 92S12 76 12 46Z" fill={fill} />
      <ellipse cx="60" cy="46" rx="50" ry="15" fill="#FFFFFF" />
      <ellipse cx="60" cy="46" rx="43" ry="11.500" fill={broth} />
      {children}
    </>
  )
}

const Leaf = ({ x, y, r = 0, s = 1 }: { x: number; y: number; r?: number; s?: number }) => (
  <path d="M0 0C5 -8 15 -8 20 0C15 8 5 8 0 0Z" fill="#14675A" transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} />
)

/** Dishes drawn flat, like the flower. The serving and numbers come from the app. */
const DISHES: { id: string; name: string; note: string; art: ReactNode }[] = [
  {
    id: 'rice-garlic', name: 'Sinangag', note: 'garlic rice',
    art: (
      <>
        <path d="M14 84C12 48 34 20 60 20S108 48 106 84C92 92 28 92 14 84Z" fill="#FFFFFF" />
        <path d="M14 84C13 74 14 66 17 58C30 72 88 74 104 60C106 68 107 76 106 84C92 92 28 92 14 84Z" fill="#FBEADA" />
        {[[38, 46], [58, 34], [80, 48], [50, 60], [70, 66], [90, 70], [30, 72]].map(([x, y]) => (
          <rect key={x} x={x} y={y} width="9" height="5" rx="2.5" fill={CRUST} transform={`rotate(${x * 3} ${x} ${y})`} />
        ))}
        {[[46, 38], [70, 42], [34, 60], [84, 62], [60, 50]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3" fill="none" stroke="#14675A" strokeWidth="2.500" />
        ))}
      </>
    ),
  },
  {
    id: 'egg-fried', name: 'Itlog', note: 'fried egg',
    art: (
      <>
        <path d="M22 62C8 46 24 26 42 30C52 12 80 14 86 30C106 28 116 50 102 62C108 80 84 92 70 82C54 96 28 86 22 62Z" fill="#FFFFFF" />
        <circle cx="62" cy="54" r="19" fill="#FFC53D" />
        <path d="M51 49A13 13 0 0 1 61 41" fill="none" stroke="#FFF1CC" strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'daing-na-bangus', name: 'Daing na bangus', note: 'fried milkfish',
    art: (
      <>
        <path d="M86 54L114 32C110 46 110 62 114 76Z" fill={SOY} />
        <path d="M6 54C18 28 62 20 94 54C62 88 18 80 6 54Z" fill={CRUST} />
        <path d="M34 72C50 80 74 74 94 54C70 62 48 66 28 62Z" fill="#FBEADA" />
        {[46, 58, 70].map((x) => <path key={x} d={`M${x} 40L${x + 8} 56`} stroke={SOY} strokeWidth="4.500" strokeLinecap="round" />)}
        <path d="M32 38C38 48 38 58 32 68" fill="none" stroke={SOY} strokeWidth="3" strokeLinecap="round" />
        <circle cx="20" cy="50" r="3.500" fill="#17171F" />
      </>
    ),
  },
  {
    id: 'chicken-adobo', name: 'Chicken adobo', note: 'skinless',
    art: (
      <Bowl fill="#FF7F4D" broth={SOY}>
        <path d="M26 44C24 28 44 22 54 32C62 40 56 52 44 52C36 54 27 52 26 44Z" fill={CRUST} />
        <path d="M60 46C58 32 76 26 86 34C96 42 90 54 78 53C68 55 61 53 60 46Z" fill={CRUST} />
        <path d="M33 36C38 31 45 31 49 35M68 38C73 33 80 34 84 38" fill="none" stroke="#FBEADA" strokeWidth="3" strokeLinecap="round" />
        <Leaf x={50} y={34} r={-38} s={1.2} />
      </Bowl>
    ),
  },
  {
    id: 'chicken-tinola', name: 'Tinola', note: 'ginger chicken soup',
    art: (
      <Bowl fill="#C42557" broth="#FFF1CC">
        <path d="M30 46C28 34 44 28 54 36C60 44 54 52 44 52C36 53 31 51 30 46Z" fill="#E3C9AF" />
        <path d="M66 50C66 38 76 32 88 34C88 46 80 52 66 50Z" fill="#86DCB6" />
        <Leaf x={50} y={48} r={-14} s={0.8} />
        <Leaf x={58} y={38} r={-60} s={0.8} />
        <Leaf x={84} y={50} r={-30} s={0.7} />
      </Bowl>
    ),
  },
  {
    id: 'monggo-guisado', name: 'Ginisang monggo', note: 'mung bean stew',
    art: (
      <Bowl fill="#7CC6FF" broth="#F2B52E">
        {[[30, 44], [40, 50], [44, 40], [54, 46], [62, 52], [66, 41], [76, 47], [86, 42], [88, 50]].map(([x, y]) => (
          <ellipse key={x} cx={x} cy={y} rx="4.500" ry="3.200" fill="#14675A" transform={`rotate(${x * 5} ${x} ${y})`} />
        ))}
        <Leaf x={48} y={34} r={-18} />
        <Leaf x={70} y={34} r={24} s={0.8} />
      </Bowl>
    ),
  },
  {
    id: 'pandesal', name: 'Pandesal', note: 'soft bread roll',
    art: (
      <>
        <path d="M12 66C8 38 34 24 60 24S112 38 108 66C106 84 88 88 60 88S14 84 12 66Z" fill={CRUST} />
        <path d="M14 72C30 80 90 80 106 72C102 85 86 88 60 88S18 85 14 72Z" fill="#FBEADA" />
        <path d="M30 46C44 36 76 36 90 46" fill="none" stroke="#FBEADA" strokeWidth="5" strokeLinecap="round" />
        {[[36, 58], [52, 52], [66, 60], [82, 54], [94, 62], [24, 62]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2" fill="#FFF1CC" />)}
      </>
    ),
  },
  {
    id: 'turon', name: 'Turon', note: 'banana spring roll',
    art: (
      <>
        {[[-24, 40, SOY], [-14, 64, CRUST]].map(([r, y, fill]) => (
          <g key={y} transform={`rotate(${r} 60 ${y})`}>
            <rect x="8" y={Number(y) - 13} width="100" height="26" rx="10" fill={String(fill)} />
            <ellipse cx="103" cy={Number(y)} rx="8" ry="11" fill="#FFC53D" />
            <path d={`M22 ${Number(y) - 5}H58M70 ${Number(y) - 5}H80`} stroke="#FBEADA" strokeWidth="4" strokeLinecap="round" />
          </g>
        ))}
      </>
    ),
  },
]

const MENU = DISHES.map((dish) => {
  const food = getFoodById(dish.id)!
  const serving = food.servings[0].label
  return { ...dish, serving, ...resolveServingTotals(food, serving, 1) }
})

function Total({ value, unit, label }: { value: number; unit?: string; label: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="mt-1 text-[17px] font-medium">{label}</dt>
      <dd className="numerals font-display text-[52px] font-extrabold leading-none tracking-tight lg:text-[72px]">{useCountUp(value, 700)}{unit}</dd>
    </div>
  )
}

/** A banana leaf, drawn to whatever box it is given. */
function BananaLeaf({ upright = false, className }: { upright?: boolean; className: string }) {
  return (
    <svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true" className={className}>
      <g transform={upright ? 'matrix(0 1 2 0 0 0) scale(.5 1)' : undefined}>
        <path d="M0 50C1 18 10 4 34 2C46 1 56 1 64 2L66.500 9L70 2C98 0 122 0 144 2L146 9L150 2C186 1 198 18 200 50C198 84 188 97 154 98L150 91L147 98C112 100 84 100 57 98L55 91L51 98C14 97 2 84 0 50Z" fill="#86DCB6" />
        {Array.from({ length: 13 }, (_, i) => 16 + i * 13).map((x) => (
          <path key={x} d={`M${x} 50L${x + 13} 12M${x} 50L${x + 13} 88`} stroke="#14675A" strokeOpacity="0.16" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        ))}
        <path d="M0 50H200" stroke="#14675A" strokeOpacity="0.45" strokeWidth="5" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  )
}

/** Tap dishes onto your plate and the protein adds up, as it does in the app. */
export function FoodTable() {
  const [picked, setPicked] = useState<string[]>(['rice-garlic', 'egg-fried', 'daing-na-bangus'])
  const plate = MENU.filter((d) => picked.includes(d.id))
  const protein = Math.round(plate.reduce((sum, d) => sum + d.proteinG, 0))
  const kcal = plate.reduce((sum, d) => sum + d.kcal, 0)

  return (
    <div data-leaf className="mt-8">
      <div className="relative px-3 py-14 sm:px-6 lg:px-16 lg:py-12">
        <BananaLeaf className="absolute inset-0 h-full w-full max-lg:hidden" />
        <BananaLeaf upright className="absolute inset-0 h-full w-full lg:hidden" />
        <ul className="relative grid grid-cols-2 gap-x-3 gap-y-4 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-8">
          {MENU.map((d) => {
            const on = picked.includes(d.id)
            return (
              <li key={d.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={`${d.name}, ${d.note}. ${d.serving}, ${d.proteinG} grams of protein, ${d.kcal} calories`}
                  onClick={() => setPicked((p) => (on ? p.filter((id) => id !== d.id) : [...p, d.id]))}
                  className="landing-dish flex w-full flex-col items-center rounded-block pb-2 text-center"
                >
                  <span className="relative block w-full max-w-[150px] lg:max-w-[190px]">
                    <span aria-hidden="true" className="landing-plate absolute inset-x-0 top-1/2 aspect-square rounded-full border-[6px] border-[#FFE3EC] bg-cream" />
                    <svg viewBox="-10 -14 140 134" aria-hidden="true" className="landing-dish-art relative block w-full">{d.art}</svg>
                    <span aria-hidden="true" className="landing-tick absolute right-1 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-ink-900 text-white">
                      <Check size={20} strokeWidth={3.5} />
                    </span>
                  </span>
                  <span className="mt-2 block font-display text-[18px] font-extrabold leading-tight lg:text-[21px]">{d.name}</span>
                  <span className="mt-0.5 block text-[14px] font-medium leading-snug lg:text-[16px]">{d.note}</span>
                  <span className="numerals mt-1.5 rounded-full bg-cream px-3 py-1 text-[14px] font-bold">{d.proteinG} g protein</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="mt-8 grid items-end gap-6 lg:grid-cols-[auto_1fr] lg:gap-16">
        <dl className="flex gap-10">
          <Total value={protein} unit="g" label="protein" />
          <Total value={kcal} label="kcal" />
        </dl>
        <p className="max-w-[34em] text-[17px] leading-snug">
          One serving of each. These are the same estimates the app uses, so treat them as close, not exact. Not on the list? Add just the numbers.
        </p>
        <p role="status" className="sr-only">{`${plate.length} on your plate: ${protein} grams of protein, ${kcal} calories`}</p>
      </div>
    </div>
  )
}

const COOK = [
  { id: 'tinolang-manok', label: 'Tinolang manok' },
  { id: 'grilled-bangus-ensalada', label: 'Grilled bangus' },
  { id: 'ginisang-monggo', label: 'Ginisang monggo' },
]
const AISLES = [['protein', 'Meat, fish and eggs'], ['produce', 'Vegetables'], ['grain', 'Rice'], ['pantry', 'Pantry']] as const

/** Pick meals and the app's own grocery list writes itself. */
export function GrocerySlip() {
  const [meals, setMeals] = useState(['tinolang-manok', 'grilled-bangus-ensalada'])
  const list = generateGroceryList(RECIPES.filter((r) => meals.includes(r.id)))
  return (
    <div data-reveal className="mt-14 grid items-center gap-8 lg:mt-20 lg:grid-cols-[1fr_440px] lg:gap-20">
      <div>
        <h3 className="font-display text-[32px] font-extrabold leading-tight lg:text-[40px]">Pick your ulam, get the grocery list</h3>
        <p className="mt-3 max-w-[30em]">Choose the meals you’ll cook this week. Bloom writes down what to buy.</p>
        <div role="group" aria-label="Meals to cook" className="mt-6 flex flex-wrap gap-2">
          {COOK.map(({ id, label }) => {
            const on = meals.includes(id)
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => setMeals((m) => (on ? m.filter((x) => x !== id) : [...m, id]))}
                className={`inline-flex min-h-[48px] items-center gap-2 rounded-full border-2 border-ink-900 px-4 text-[16px] font-bold transition-[transform,background-color,color] duration-300 active:scale-[0.97] ${on ? 'bg-ink-900 text-white' : 'bg-white'}`}
              >
                <Check size={18} strokeWidth={3} aria-hidden="true" className={on ? '' : 'opacity-25'} />
                {label}
              </button>
            )
          })}
        </div>
      </div>
      <div className="m-phone [--rise:80px]">
        <div className="landing-slip min-h-[560px] bg-white px-7 pb-12 pt-8">
          <p className="font-display text-[26px] font-extrabold">Grocery list</p>
          {meals.length === 0 && <p className="mt-4 text-[16px]">Pick a meal to start your list.</p>}
          {AISLES.map(([key, title]) =>
            list[key].length ? (
              <div key={key} className="mt-4">
                <p className="text-[14px] font-bold text-ink-500">{title}</p>
                <ul>
                  {list[key].map((item) => (
                    <li key={item.name} className="landing-item flex items-baseline justify-between gap-4 border-b-2 border-dotted border-cream-edge py-1.5 text-[16px] font-medium leading-snug">
                      <span>{item.name}</span>
                      <span className="numerals shrink-0 text-[15px] font-bold">{item.qty}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null
          )}
        </div>
      </div>
    </div>
  )
}
