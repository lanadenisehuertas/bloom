import { CSSProperties } from 'react'
import { Apple, CalendarHeart, Camera, Check, Dumbbell, LineChart, Plus, Share, SquarePlus } from 'lucide-react'
import { Phone, Screen } from './Phone'
import { PosyMood } from './Posy'
import { TurningPhone } from './TurningPhone'

const TILE_TITLE = 'font-display text-[30px] font-extrabold leading-tight'
// --crop is the visible height of the screen; landing.css pans the rest into view.
const CROP = 'm-phone [--crop:281px] mx-auto mt-6 w-full max-w-[290px]'

/** Uneven tiles on purpose: the tall and wide ones are the screens you use most.
 *  On a phone they sit in one row you swipe, with the next one peeking in. */
export function AppTiles() {
  return (
    <div tabIndex={0} role="group" aria-label="App screens" className="landing-tiles mt-10 gap-4 max-md:-mx-6 max-md:flex max-md:snap-x max-md:snap-mandatory max-md:scroll-px-6 max-md:overflow-x-auto max-md:px-6 md:grid md:grid-cols-2 lg:grid-cols-12">
      <article data-reveal data-tilt-area className="landing-tile max-md:w-[84%] max-md:shrink-0 max-md:snap-start flex flex-col overflow-hidden rounded-block bg-lilac px-6 pt-7 lg:col-span-4 lg:row-span-2">
        <h3 className={TILE_TITLE}>Today</h3>
        <p className="mt-1">One button starts the right session for your day.</p>
        <Phone crop className={`${CROP} max-lg:h-[364px] lg:mt-auto lg:[--crop:100%]`}>
          <Screen name="today-period" alt="Today screen on a period day with a note giving full permission to rest" />
        </Phone>
      </article>
      <article data-reveal data-tilt-area className="landing-tile max-md:w-[84%] max-md:shrink-0 max-md:snap-start grid overflow-hidden rounded-block bg-sky px-6 pt-7 lg:col-span-8 lg:grid-cols-[1fr_280px] lg:gap-8 lg:px-9">
        <div className="lg:pb-8">
          <h3 className={TILE_TITLE}>Workout</h3>
          <p className="mt-1">4 strength days a week, with 2 dumbbells and a band.</p>
          <ul className="mt-5 space-y-2 text-[17px] font-bold max-lg:hidden">
            {['Glutes & hips', 'Upper body, arms & back', 'Core & waist', 'Legs, glutes & cardio'].map((d) => (
              <li key={d} className="flex items-center gap-3">
                <Check size={20} strokeWidth={3} aria-hidden="true" className="shrink-0" />
                {d}
              </li>
            ))}
          </ul>
        </div>
        <Phone crop className={`${CROP} h-[364px] lg:mt-0 lg:h-[394px] lg:[--crop:311px]`}>
          <Screen name="workout" alt="Workout screen listing the moves, sets and reps for Glutes and Hips" />
        </Phone>
      </article>
      <article data-reveal data-tilt-area className="landing-tile max-md:w-[84%] max-md:shrink-0 max-md:snap-start overflow-hidden rounded-block bg-coral px-6 pt-7 lg:col-span-4">
        <h3 className={TILE_TITLE}>Food</h3>
        <p className="mt-1">See what you have left today, and log a meal again in one tap.</p>
        <Phone crop className={`${CROP} h-[364px]`}>
          <Screen name="food" alt="Food screen with calories and protein for today and recent meals such as chicken adobo" />
        </Phone>
      </article>
      <article data-reveal data-tilt-area className="landing-tile max-md:w-[84%] max-md:shrink-0 max-md:snap-start overflow-hidden rounded-block bg-mint px-6 pt-7 lg:col-span-4">
        <h3 className={TILE_TITLE}>Cycle</h3>
        <p className="mt-1">See when your next period is likely, and mark it when it comes.</p>
        <Phone crop className={`${CROP} h-[364px]`}>
          <Screen name="cycle" alt="Cycle screen on day 18 with the cycle ring and calendar" />
        </Phone>
      </article>
      <article data-reveal data-tilt-area className="landing-tile max-md:w-[84%] max-md:shrink-0 max-md:snap-start grid overflow-hidden rounded-block bg-sun px-6 pt-7 md:col-span-2 lg:col-span-12 lg:grid-cols-[1fr_360px] lg:px-9">
        <div className="lg:self-center lg:pb-8">
          <h3 className={TILE_TITLE}>Progress</h3>
          <p className="mt-1 max-w-[28em]">A 7-day average, so one salty dinner can’t scare you.</p>
        </div>
        <Phone crop className={`${CROP} h-[364px] lg:mt-0 lg:max-w-[340px]`}>
          <Screen name="progress" alt="Progress screen with a 7-day average weight" />
        </Phone>
      </article>
    </div>
  )
}

/** Eight pills fill up. For the mini session the last five drop away again. */
function Moves({ count, label }: { count: number; label: string }) {
  return (
    <div data-reveal className="mt-6">
      <p className="text-[18px] font-bold">{label}</p>
      <div aria-hidden="true" className="mt-2 flex gap-2">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className={`h-9 flex-1 overflow-hidden rounded-full ${i < count ? '' : 'border-2 border-white/50'}`}>
            <span
              className={`block h-full rounded-full bg-sun ${i < count ? (count === 8 ? 'm-fill' : '') : 'm-drop'}`}
              style={{ '--d': `${i < count ? i * 70 : 500 + (7 - i) * 120}ms` } as CSSProperties}
            />
          </span>
        ))}
      </div>
    </div>
  )
}

export function BadDays() {
  return (
    <section id="bad-days" data-tilt-area aria-labelledby="bad-days-title" className="overflow-clip bg-rose text-white">
      <div className="landing-wrap grid gap-10 pt-16 lg:grid-cols-[1.2fr_400px] lg:items-center lg:gap-20 lg:pt-24">
        <div className="lg:pb-24">
          <h2 id="bad-days-title" className="landing-h2">Bad day? 10 minutes counts</h2>
          <p className="mt-4 max-w-[32em]">Tap “10 min” and Bloom cuts the session to its first 3 moves. It still goes on your week as a day you showed up.</p>
          <Moves count={8} label="Full glutes and hips day: 8 moves" />
          <Moves count={3} label="Mini session: 3 moves" />
          <div className="mt-8 flex items-center gap-4 lg:gap-6">
            <PosyMood phase="menstrual" className="w-[128px] shrink-0 lg:w-[190px]" />
            <p className="max-w-[18em] rounded-block bg-white px-5 py-4 font-display text-[20px] font-extrabold leading-snug text-ink-900 lg:text-[24px]">On period days: “Full permission to rest if cramping.”</p>
          </div>
        </div>
        <div data-reveal className="h-[520px] lg:h-[660px] lg:self-end">
          <TurningPhone
            name="bad"
            alt="Mini session on a phone, move 1 of 3, with a Set 1 done button"
            width={1056}
            height={1916}
            className="m-phone mx-auto w-[330px] lg:w-[414px]"
          />
        </div>
      </div>
    </section>
  )
}

const KEPT = [
  { icon: CalendarHeart, label: 'Period days and symptoms' },
  { icon: Dumbbell, label: 'Workouts' },
  { icon: LineChart, label: 'Weight and sizes' },
  { icon: Apple, label: 'Meals' },
  { icon: Camera, label: 'Progress photos' },
]

export function PrivacyDiagram() {
  return (
    <figure data-reveal className="mt-10 grid items-center gap-6 lg:grid-cols-[320px_1fr_300px]">
      <Phone className="mx-auto w-full max-w-[320px]">
        <div className="px-4 pb-6 pt-3">
        <p className="font-display text-[22px] font-extrabold">Stays in here</p>
        <ul className="mt-4 space-y-3">
          {KEPT.map(({ icon: Icon, label }) => (
            <li key={label} className="flex min-h-[76px] items-center gap-3 rounded-chip bg-blush px-4 text-[17px] font-bold">
              <Icon size={22} aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
        </div>
      </Phone>
      <div className="flex items-center gap-3 max-lg:mx-auto max-lg:flex-col" aria-hidden="true">
        <span className="m-wipe border-dotted border-ink-900 max-lg:h-8 max-lg:border-l-4 lg:flex-1 lg:border-t-4" />
        <span style={{ '--d': '1800ms' } as CSSProperties} className="m-pop rounded-full bg-ink-900 px-5 py-3 text-[17px] font-bold text-white">Stops here</span>
      </div>
      <figcaption className="rounded-block border-[3px] border-dashed border-ink-500 p-7 text-center text-ink-700">
        <span className="block font-display text-[24px] font-extrabold text-ink-900">No Bloom server</span>
        Your logs are not uploaded. <strong className="m-marker text-ink-900" style={{ '--d': '2300ms' } as CSSProperties}>There is nowhere to upload them.</strong>
      </figcaption>
    </figure>
  )
}

const INSTALL_ART = 'flex h-[104px] items-center justify-center rounded-chip bg-cream-deep'
const INSTALL_TITLE = 'mt-4 font-display text-[26px] font-extrabold leading-tight'

export function InstallSteps() {
  return (
    <>
      <ol data-reveal className="mt-10 grid gap-8 lg:grid-cols-3 lg:gap-12">
        <li className="landing-install">
          <div className={INSTALL_ART} aria-hidden="true">
            <span className="m-pop w-[84%] rounded-full bg-white px-4 py-3 text-center text-[16px] font-medium">bloom-liart-delta.vercel.app</span>
          </div>
          <h3 className={INSTALL_TITLE}>1. Open Bloom in Safari</h3>
          <p className="mt-1">These iPhone steps use Safari, so open this page there first.</p>
        </li>
        <li className="landing-install">
          <div className={INSTALL_ART} aria-hidden="true">
            <span style={{ '--d': '350ms' } as CSSProperties} className="m-pop flex h-[76px] w-[76px] items-center justify-center rounded-full bg-sun"><Share size={36} className="landing-nudge" /></span>
          </div>
          <h3 className={INSTALL_TITLE}>2. Tap Share</h3>
          <p className="mt-1">It’s the square with an arrow pointing up.</p>
        </li>
        <li className="landing-install">
          <div className={INSTALL_ART} aria-hidden="true">
            <span style={{ '--d': '700ms' } as CSSProperties} className="m-pop flex w-[84%] items-center justify-between rounded-chip bg-white px-5 py-4 text-[17px] font-bold">
              Add to Home Screen <SquarePlus size={26} className="landing-nudge" />
            </span>
          </div>
          <h3 className={INSTALL_TITLE}>3. Tap Add to Home Screen</h3>
          <p className="mt-1">Bloom lands next to your other apps and works offline.</p>
        </li>
      </ol>
      <p className="mt-10 max-w-[38em] text-[17px] text-ink-700">On Android, open your browser’s menu and look for “Install app” or “Add to Home screen”.</p>
    </>
  )
}

const FAQ: [string, string][] = [
  ['My cycle is irregular. Will this work?', 'Partly. Bloom predicts from the average of up to your last 6 cycles, so the more yours change, the less useful its guesses are. Mark each period when it starts and Bloom adjusts. You can also set today’s phase yourself. If your periods are often irregular or stop, talk to a doctor.'],
  ['I use hormonal birth control.', 'Bloom’s phases assume a natural cycle. With the pill, implant, injection or a hormonal IUD, your bleeding may not follow them, so the phase tips may not fit you. You can skip the calendar and still use the workouts and food log.'],
  ['I don’t get a period.', 'You can use Bloom without marking one. You get the normal plan, with the 10-minute option whenever you want it.'],
  ['Does syncing make you stronger?', 'That isn’t proven. Bloom syncs to make hard days easier to handle. It doesn’t promise bigger results.'],
  ['What do I need at home?', '2 dumbbells and a resistance band. Moves come with form cues and links to videos.'],
  ['What does it cost?', 'Nothing. There is no subscription, no login and no app store.'],
  ['Who can see my period dates?', 'Anyone who can use your unlocked phone. Nobody else, unless you share a backup file. Clearing your browser data erases everything, so save a backup from the You tab now and then.'],
  ['Can I use it as birth control?', 'No. Bloom’s ovulation day is a rough calendar guess. It can’t tell you when you can or can’t get pregnant.'],
]

export function Questions() {
  return (
    <div className="mt-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-16">
      {[FAQ.slice(0, 4), FAQ.slice(4)].map((column, i) => (
        <div key={i} className={`border-ink-900 ${i ? 'lg:border-t-[3px]' : 'border-t-[3px]'}`}>
          {column.map(([q, a]) => (
        <details key={q} className="border-b-[3px] border-ink-900">
          <summary className="flex min-h-[68px] cursor-pointer items-center justify-between gap-4 py-3 font-display text-[21px] font-extrabold leading-snug lg:text-[24px]">
            {q}
            <Plus size={26} strokeWidth={3} aria-hidden="true" className="landing-plus shrink-0 transition-transform duration-200" />
          </summary>
          <p className="max-w-[40em] pb-6">{a}</p>
        </details>
          ))}
        </div>
      ))}
    </div>
  )
}
