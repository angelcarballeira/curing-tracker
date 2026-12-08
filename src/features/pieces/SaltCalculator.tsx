import { useState } from 'react'
import Field, { inputClass } from '../../components/Field'
import { es } from '../../i18n/es'
import {
  DEFAULT_PCT,
  calculateSaltRecipe,
  isUsualSaltPct,
} from '../../lib/salt'

interface Props {
  weightG: number
  // The form owns the "details" text, so the calculator only hands it a line.
  onAddToDetail: (text: string) => void
}

// 37.5 -> "37,5"
const fmt = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 })

export default function SaltCalculator({ weightG, onAddToDetail }: Props) {
  // Strings in state, numbers only when calculating (same rule as the forms).
  const [saltPct, setSaltPct] = useState(String(DEFAULT_PCT.salt))
  const [cureSaltPct, setCureSaltPct] = useState(String(DEFAULT_PCT.cureSalt))
  const [sugarPct, setSugarPct] = useState(String(DEFAULT_PCT.sugar))

  const salt = Number(saltPct) || 0
  const cureSalt = Number(cureSaltPct) || 0
  const sugar = Number(sugarPct) || 0

  const recipe = calculateSaltRecipe({
    weightG,
    saltPct: salt,
    cureSaltPct: cureSalt,
    sugarPct: sugar,
  })

  function handleAdd() {
    const parts = [`${es.salt.saltLabel} ${fmt(salt)} % (${fmt(recipe.saltG)} g)`]
    if (cureSalt > 0) {
      parts.push(`${es.salt.cureSaltLabel} ${fmt(cureSalt)} % (${fmt(recipe.cureSaltG)} g)`)
    }
    if (sugar > 0) {
      parts.push(`${es.salt.sugarLabel} ${fmt(sugar)} % (${fmt(recipe.sugarG)} g)`)
    }
    onAddToDetail(`${es.salt.detailPrefix}: ${parts.join(' · ')}`)
  }

  const results = [
    { label: es.salt.saltLabel, grams: recipe.saltG },
    { label: es.salt.cureSaltLabel, grams: recipe.cureSaltG },
    { label: es.salt.sugarLabel, grams: recipe.sugarG },
  ]

  return (
    // <details> is a native collapsible: keyboard and screen reader friendly,
    // and it needs no state of ours.
    <details className="rounded-xl border border-stone-200 p-4 dark:border-stone-700">
      <summary className="cursor-pointer font-medium">{es.salt.title}</summary>

      {weightG <= 0 ? (
        <p className="mt-3 text-sm text-stone-500 dark:text-stone-400">
          {es.salt.needWeight}
        </p>
      ) : (
        <div className="mt-3 space-y-4">
          <p className="text-sm text-stone-500 dark:text-stone-400">
            {es.salt.intro}
          </p>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={es.salt.saltPct} htmlFor="saltPct">
              <input
                id="saltPct"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={saltPct}
                onChange={(e) => setSaltPct(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label={es.salt.cureSaltPct} htmlFor="cureSaltPct">
              <input
                id="cureSaltPct"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={cureSaltPct}
                onChange={(e) => setCureSaltPct(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label={es.salt.sugarPct} htmlFor="sugarPct">
              <input
                id="sugarPct"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={sugarPct}
                onChange={(e) => setSugarPct(e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>

          {!isUsualSaltPct(salt) && (
            <p role="alert" className="text-sm text-amber-700 dark:text-amber-400">
              {es.salt.unusualSalt}
            </p>
          )}
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {es.salt.cureSaltHint}
          </p>

          <dl className="grid grid-cols-3 gap-2 text-center">
            {results.map(({ label, grams }) => (
              <div
                key={label}
                className="rounded-lg bg-stone-100 p-2 dark:bg-stone-800"
              >
                <dt className="text-xs text-stone-500 dark:text-stone-400">{label}</dt>
                <dd className="text-lg font-semibold">{fmt(grams)} g</dd>
              </div>
            ))}
          </dl>

          <p className="text-xs text-stone-500 dark:text-stone-400">
            {es.salt.scaleTip}
          </p>

          <button
            type="button" // inside the form: without this it would submit it
            onClick={handleAdd}
            className="rounded-lg border border-emerald-600 px-3 py-2 text-sm text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950"
          >
            {es.salt.addToDetail}
          </button>
        </div>
      )}
    </details>
  )
}