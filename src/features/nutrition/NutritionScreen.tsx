import { useState } from 'react'
import { ArrowLeft, Check, ShoppingBasket } from 'lucide-react'
import { Card } from '../../components/Card'
import { TONE_MUTED } from '../../components/tones'
import { Button } from '../../components/Button'
import { ProgressRing } from '../../components/ProgressRing'
import { RECIPES, Recipe } from '../../data/recipes'
import { useTargets } from '../../hooks/useTargets'
import { useFoodLog } from '../../hooks/useFoodLog'
import { computeCalorieProgress } from '../../domain/calories'
import { GroceryList } from './GroceryList'
import { FoodLogger } from './FoodLogger'

const SLOT_LABELS: Record<Recipe['slot'], string> = {
  breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Snack', dinner: 'Dinner',
}

/**
 * Group the recipe list by meal slot, keeping each slot in the order it first
 * appears in RECIPES — so the sections follow the data, never a hardcoded list.
 */
function groupBySlot(recipes: Recipe[]) {
  const groups: { slot: Recipe['slot']; recipes: Recipe[] }[] = []
  for (const recipe of recipes) {
    const group = groups.find((g) => g.slot === recipe.slot)
    if (group) group.recipes.push(recipe)
    else groups.push({ slot: recipe.slot, recipes: [recipe] })
  }
  return groups
}

export function NutritionScreen() {
  const targets = useTargets()
  const { totals } = useFoodLog()
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [showGroceryList, setShowGroceryList] = useState(false)

  const progress = computeCalorieProgress(totals.kcal, targets.calorieTarget)
  const proteinFraction =
    targets.proteinTarget > 0 ? Math.min(1, Math.max(0, totals.proteinG / targets.proteinTarget)) : 0

  function toggle(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const selectedRecipes = RECIPES.filter((r) => selectedIds.includes(r.id))

  if (showGroceryList) {
    return (
      <div className="space-y-4">
        <Button
          variant="ghost"
          className="gap-2 px-2 no-underline"
          onClick={() => setShowGroceryList(false)}
        >
          <ArrowLeft size={18} aria-hidden="true" />
          Back
        </Button>
        <header className="px-1">
          <p className="text-label font-medium text-ink-500">Shopping</p>
          <h1 className="font-display text-3xl font-extrabold leading-tight">Grocery list</h1>
        </header>
        <GroceryList recipes={selectedRecipes} />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <header className="px-1">
        <p className="text-label font-medium text-ink-500">Today</p>
        <h1 className="font-display text-3xl font-extrabold leading-tight">Food</h1>
      </header>

      {/* Hero: the number she's actually steering by, tracked against what's
          actually been logged today (not just the static target). */}
      <Card tone="rose" data-testid="daily-target">
        <div className="flex items-center gap-4">
          <ProgressRing
            value={progress.fractionOfTarget}
            label={progress.isOverTarget ? 'over target' : 'of target'}
            trackClass="stroke-white/25"
            barClass="stroke-white"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="numerals font-display text-numeral font-extrabold">
                {Math.abs(progress.remaining)}
              </span>
            </div>
            <p className={`mt-1 text-label font-medium ${TONE_MUTED.rose}`}>
              {progress.isOverTarget
                ? `kcal over your ${targets.calorieTarget} target today. One day doesn't change the trend.`
                : `kcal remaining of ${targets.calorieTarget} today`}
            </p>
            <div className="mt-3">
              <div className="flex items-baseline justify-between">
                <span className={`text-label font-medium ${TONE_MUTED.rose}`}>Protein</span>
                <span className="numerals text-label font-bold text-white">
                  {totals.proteinG}g / {targets.proteinTarget}g
                </span>
              </div>
              <div className="mt-1 h-2 w-full rounded-full bg-white/25">
                <div
                  className="h-2 rounded-full bg-white transition-[width] duration-200"
                  style={{ width: `${Math.round(proteinFraction * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </Card>

      <FoodLogger />

      <header className="px-1 pt-2">
        <h2 className="font-display text-2xl font-extrabold leading-tight">Meal ideas</h2>
        <p className="mt-1 text-label font-medium text-ink-500">
          Budget-friendly recipes. Tap the ones you&rsquo;ll cook this week to build a grocery list.
        </p>
      </header>

      {groupBySlot(RECIPES).map(({ slot, recipes }) => (
        <section key={slot} className="space-y-3">
          <div className="flex items-baseline gap-2 px-1">
            <h3 className="font-display text-lg font-bold">{SLOT_LABELS[slot]}</h3>
            <span className="numerals text-label font-medium text-ink-500">
              {recipes.length} option{recipes.length === 1 ? '' : 's'}
            </span>
          </div>

          {recipes.map((recipe) => {
            const isSelected = selectedIds.includes(recipe.id)
            return (
              <button
                key={recipe.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggle(recipe.id)}
                className={`flex w-full items-center gap-3 rounded-block p-5 text-left transition-colors duration-200 active:scale-[0.99] ${
                  isSelected ? 'bg-mint text-ink-900' : 'bg-white text-ink-900'
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[17px] font-extrabold leading-snug">
                    {recipe.name}
                  </span>
                  <span className="numerals mt-2 inline-block rounded-chip bg-ink-900/5 px-3 py-1 text-label font-bold">
                    {recipe.kcal} kcal · {recipe.proteinG}g protein
                  </span>
                </span>
                {/* Never colour alone: selection also carries a check mark. */}
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    isSelected ? 'bg-ink-900 text-mint' : 'border-2 border-cream-edge'
                  }`}
                >
                  {isSelected && <Check size={17} strokeWidth={3} aria-hidden="true" />}
                </span>
              </button>
            )
          })}
        </section>
      ))}

      {/* Sticky inside the scroll area (not viewport-fixed), so it always sits
          right above the nav whatever the nav's safe-area height is. */}
      {/* Appears once there is something to build: a disabled grey slab read as
          broken. The intro above already says to tap meals to build one. */}
      {selectedRecipes.length > 0 && (
        <div className="sheet-in sticky bottom-0 -mx-4 -mb-6 bg-cream px-4 pb-4 pt-3">
          <Button className="w-full gap-2" onClick={() => setShowGroceryList(true)}>
            <ShoppingBasket size={18} aria-hidden="true" />
            {`Grocery list for ${selectedRecipes.length} meal${selectedRecipes.length === 1 ? '' : 's'}`}
          </Button>
        </div>
      )}
    </div>
  )
}
