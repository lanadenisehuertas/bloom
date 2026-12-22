import { ReactNode, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { FOODS } from '../../data/foods'
import { CompareGardens, HormoneChart } from './Charts'
import { CycleWheel } from './CycleWheel'
import { BloomMark, Petals, Seal } from './Flower'
import { FoodTable, GrocerySlip } from './Food'
import { LatePeriod } from './LatePeriod'
import { useNoneVisible, useRipple, useScrollReveal, useTilt } from './motion'
import { Moves } from './Moves'
import { PosyClip } from './Posy'
import { AppTiles, BadDays, InstallSteps, PrivacyDiagram, Questions } from './Sections'
import { TurningPhone } from './TurningPhone'
import { Tutorial } from './Tutorial'
import './landing.css'

const TITLE = 'Bloom: a workout plan that goes easy on period days'

function StartButton({ className = '' }: { className?: string }) {
  return (
    <Link
      to="/onboarding"
      className={`landing-cta inline-flex min-h-[60px] items-center justify-center gap-3 rounded-full bg-ink-900 pl-6 pr-8 text-[18px] font-bold text-white active:scale-[0.97] ${className}`}
    >
      <BloomMark size={28} className="landing-flower" />
      Start my plan
    </Link>
  )
}

/** Keeps the one action in reach on a long page. Steps aside for the other Start
 *  buttons, and for the parts you use or read closely, which need the whole screen. */
function FloatingStart() {
  const show = useNoneVisible('[data-start], #sync, #how [data-reveal], .landing-late, [data-moves], [data-leaf], #install ol, #questions details')
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-6 pb-[max(16px,env(safe-area-inset-bottom))] transition-[transform,visibility] duration-300 lg:pb-6 ${
        show ? '' : 'invisible translate-y-full'
      }`}
    >
      <StartButton className="pointer-events-auto border-[3px] border-cream max-lg:min-h-[54px] max-lg:text-[17px]" />
    </div>
  )
}

function Section({ id, title, intro, className = '', children }: {
  id: string
  title: string
  intro?: string
  className?: string
  children: ReactNode
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`py-16 lg:py-28 ${className}`}>
      <div className="landing-wrap">
        <h2 id={`${id}-title`} className="landing-h2 max-w-[18em]">{title}</h2>
        {intro && <p className="mt-4 max-w-[36em]">{intro}</p>}
        {children}
      </div>
    </section>
  )
}

function Hero() {
  const flower = useRef<SVGSVGElement>(null)
  useRipple(flower)
  return (
    <header data-tilt-area className="relative overflow-hidden bg-blush">
      <div className="landing-wrap">
        <div className="flex min-h-[64px] items-center justify-between lg:min-h-[88px]">
          <span className="flex items-center gap-2 font-display text-[26px] font-extrabold"><BloomMark />Bloom</span>
          <a href="#sync" className="inline-flex min-h-[48px] items-center rounded-full bg-cream px-5 text-[16px] font-bold transition-[transform,background-color] duration-200 hover:bg-white active:scale-[0.97]">
            See how it syncs
          </a>
        </div>
        <div className="grid lg:min-h-[700px] lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div className="relative z-10 pb-5 pt-2 lg:pb-20">
            <h1>A workout plan that goes easy on period days</h1>
            <p className="mt-3 max-w-[23em] leading-snug lg:mt-6 lg:max-w-[20em] lg:text-[22px]">
              Tap the day your period starts. Bloom sets your reps and rest for every day after it.
            </p>
            <div data-start className="mt-5 lg:mt-8"><StartButton /></div>
            <p className="mt-3 text-[16px] font-medium">Free. No login. 2 dumbbells and a band.</p>
          </div>
          <div className="relative h-[430px] lg:h-[700px]">
            <svg ref={flower} viewBox="-210 -210 420 420" aria-hidden="true" className="landing-turn absolute left-1/2 top-[-60px] w-[620px] max-w-none -translate-x-1/2 lg:left-[54%] lg:top-[-110px] lg:w-[920px]">
              <Petals opening />
            </svg>
            <div className="landing-drift absolute left-1/2 top-0 w-[300px] -translate-x-1/2 [--drift:-70px] lg:left-[54%] lg:top-[-30px] lg:w-[382px]">
              <TurningPhone
                name="hero"
                eager
                alt="Bloom’s Cycle screen on a phone, day 2 of a period, with the cycle ring, the next expected period and a calendar"
                width={1036}
                height={1912}
                className="landing-enter"
              />
            </div>
            <PosyClip
              clip="wave"
              alt="Posy, Bloom’s flower mascot, waving hello"
              className="absolute bottom-[-6px] left-[-14px] w-[168px] lg:bottom-[6px] lg:left-[-3%] lg:w-[290px]"
            />
            <Seal lines={['30% fewer', 'reps today']} className="landing-seal [--drift:-130px] absolute right-0 top-[220px] w-[112px] lg:right-[2%] lg:top-[380px] lg:w-[156px]" />
          </div>
        </div>
      </div>
    </header>
  )
}

const SOURCES = [
  ['Colenso-Semple and others (2023), review of cycle phase and strength training, Frontiers in Sports and Active Living', 'https://www.frontiersin.org/articles/10.3389/fspor.2023.1054542/full'],
  ['Cleveland Clinic (2022), Menstrual Cycle: Overview & Phases', 'https://my.clevelandclinic.org/health/body/10132-menstrual-cycle'],
  ['MSD Manual, Consumer Version, Menstrual Cycle', 'https://www.msdmanuals.com/home/women-s-health-issues/biology-of-the-female-reproductive-system/menstrual-cycle'],
  ['Office on Women’s Health (2026), Your menstrual cycle and your health', 'https://www.womenshealth.gov/menstrual-cycle/your-menstrual-cycle-and-your-health'],
  ['NHS (2026), Missed or late periods', 'https://www.nhs.uk/symptoms/missed-or-late-periods/'],
  ['NHS (2024), PMS (premenstrual syndrome)', 'https://www.nhs.uk/conditions/pre-menstrual-syndrome/'],
]

function Footer() {
  const flower = useRef<SVGSVGElement>(null)
  useRipple(flower)
  return (
    <footer className="overflow-hidden bg-blush">
      <div className="landing-wrap pt-16 text-center lg:pt-28">
        <h2 className="landing-h2 mx-auto max-w-[14em]">Your next period can come with an easier plan</h2>
        <div data-start className="mt-8"><StartButton /></div>
        <div data-reveal className="relative mx-auto mt-10 max-w-[760px]">
          <svg ref={flower} viewBox="-210 -210 420 230" aria-hidden="true" className="block w-full"><Petals opening /></svg>
          <PosyClip clip="jump" className="absolute bottom-[-4%] left-1/2 w-[54%] -translate-x-1/2" />
        </div>
      </div>
      <div className="bg-ink-900 py-12 text-[16px] text-white">
        <div className="landing-wrap grid gap-8 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="font-display text-[20px] font-extrabold">Health note</h2>
            <p className="mt-2">
              Bloom is not medical advice and not contraception. Phase dates are estimates. Talk to a doctor about severe pain, very heavy bleeding or missed periods, and before training while injured or pregnant.
            </p>
          </div>
          <div>
            <h2 className="font-display text-[20px] font-extrabold">Where the health facts come from</h2>
            <ul className="mt-2">
              {SOURCES.map(([label, href]) => (
                <li key={href}>
                  <a href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-[48px] items-center py-1.5 leading-snug underline underline-offset-4">{label}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default function LandingPage() {
  const root = useScrollReveal()
  useTilt(root)
  useEffect(() => {
    const previous = document.title
    document.title = TITLE
    // The app locks zoom so inputs don't jump; a reading page should allow it.
    const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
    const locked = viewport?.content
    if (viewport) viewport.content = 'width=device-width, initial-scale=1, viewport-fit=cover'
    return () => {
      document.title = previous
      if (viewport && locked) viewport.content = locked
    }
  }, [])

  return (
    <div ref={root} className="landing bg-cream text-ink-900">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink-900 focus:px-5 focus:py-3 focus:font-bold focus:text-white">
        Skip to content
      </a>
      <Hero />
      <main id="main">
        <Section id="compare" title="Most plans ask the same of you all month" intro="Day 2 and day 12 can feel very different. Bloom gives them different reps.">
          <CompareGardens />
        </Section>
        <CycleWheel />
        <Section id="why" title="Why sync with your period?" intro="Two hormones rise and fall through your cycle. Some people notice high-energy days and heavy, tired days. Bloom makes room for both.">
          <HormoneChart />
          <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
            <h3 className="font-display text-[32px] font-extrabold leading-tight lg:text-[40px]">The honest part</h3>
            <div data-reveal className="max-w-[34em] space-y-4">
              <p>A 2023 research review found no clear proof that training by cycle phase builds more strength. Studies disagree, and people differ a lot.</p>
              <p><strong className="m-marker">So Bloom syncs for comfort.</strong> Less on days many people feel rough, more room on days they often feel good. How you feel comes first, and you can always do more or less than the plan says.</p>
            </div>
          </div>
        </Section>
        <Section id="how" title="How to use Bloom, in 5 steps" intro="Pick a step. Step 2 has a calendar you can really tap." className="bg-[#FFE3EC]">
          <Tutorial />
        </Section>
        <Section id="moves" title="Posy shows you each move" intro="Pick one and follow along. These are real moves from the plan.">
          <Moves />
        </Section>
        <Section id="late" title="What if your period is late?" intro="Nothing breaks. Slide the dot to wait, then tap when it starts." className="bg-[#ECE8FF]">
          <LatePeriod />
        </Section>
        <Section id="inside" title="What’s inside" intro="Real screens, filled with a made-up person’s data.">
          <AppTiles />
        </Section>
        <Section id="food" title="Your food is already on the list" intro={`${FOODS.length} foods are built in, from sinangag to turon. Tap what you ate.`} className="bg-sun">
          <FoodTable />
          <GrocerySlip />
        </Section>
        <BadDays />
        <Section id="privacy" title="Your period is your business" intro="Everything you log is saved in your phone’s browser. There’s no account to make.">
          <PrivacyDiagram />
        </Section>
        <Section id="install" title="Put Bloom on your iPhone" className="bg-white">
          <InstallSteps />
        </Section>
        <Section id="questions" title="Good questions">
          <Questions />
        </Section>
      </main>
      <Footer />
      <FloatingStart />
    </div>
  )
}
