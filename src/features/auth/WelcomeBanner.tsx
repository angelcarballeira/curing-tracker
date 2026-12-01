import { format } from 'date-fns'
import { es as esLocale } from 'date-fns/locale'
import { es } from '../../i18n/es'
import { useToday } from './useToday'

// date-fns gives "lunes 23 de noviembre". Spanish writes weekdays in lowercase,
// but at the start of a line we want a capital letter.
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export default function WelcomeBanner({ username }: { username: string }) {
  const today = useToday()
  const date = capitalize(format(today, "EEEE d 'de' MMMM", { locale: esLocale }))

  return (
    <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-stone-600 dark:text-stone-300">
      <span>
        {es.auth.welcome}{' '}
        <strong className="font-semibold text-stone-900 dark:text-stone-100">
          {username}
        </strong>
      </span>
      <span aria-hidden="true">·</span>
      <time dateTime={format(today, 'yyyy-MM-dd')}>{date}</time>
    </p>
  )
}