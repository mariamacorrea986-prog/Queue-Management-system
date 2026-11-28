import { Link } from 'react-router-dom'
import Step from '../../components/Step'

// The rules in plain words. It describes how the queue behaves without quoting numbers that an admin can change.
const STEPS = [
  { title: 'Check in at the station', text: 'Tap Check in while you are at the station. We read your location once to confirm you are there. Checking in from home does not work.' },
  { title: 'Wait for your number', text: 'A few minutes after you check in, you get a queue number. Numbers follow the order people arrived, so tapping fast from far away gains nothing.' },
  { title: 'Wait to be called', text: 'When a bus has free seats, the driver calls the next numbers. Students with approved priority are called first for the priority seats.' },
  { title: 'Board before the timer ends', text: 'Your ticket turns green and your phone vibrates. You have a short time to get on the bus.' },
]

const QUESTIONS = [
  { q: 'My phone has no GPS, or check-in keeps failing.', a: 'Go to the station operator. They can check you in by hand, and you get a number in the same queue.' },
  { q: 'Can I cancel my booking?', a: 'Yes, until you are called. Open My booking and tap Cancel. If you check in again, you join at the back.' },
  { q: 'What if I miss my call?', a: 'The driver can skip you and call the next student. Stay at the station and keep this screen open so you do not miss it.' },
  { q: 'Who can see my location?', a: 'It is used only to confirm you are at the station. Your coordinates are erased automatically after a short time, and the booking record stays.' },
  { q: 'How do I get priority?', a: 'Send a request on the Priority page. Once an operator approves it, you join the priority lane automatically when you check in.' },
]

export default function Help() {
  return (
    <div className="mx-auto max-w-lg space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">How the queue works</h1>
        <p className="mt-1 text-slate-600">One queue, in the order students arrive.</p>
      </div>

      <ol className="rounded-3xl bg-white p-6 shadow-sm">
        {STEPS.map((step, index) => (
          <Step key={step.title} number={index + 1} title={step.title} state="active" last={index === STEPS.length - 1}>
            <p className="text-sm text-slate-700">{step.text}</p>
          </Step>
        ))}
      </ol>

      <section>
        <h2 className="mb-3 font-display text-xl font-bold">Common questions</h2>
        <div className="divide-y divide-slate-200 overflow-hidden rounded-3xl bg-white shadow-sm">
          {QUESTIONS.map((item) => (
            <details key={item.q} className="group px-5 py-4">
              <summary className="cursor-pointer list-none font-medium marker:hidden">
                <span className="flex items-center justify-between gap-3">
                  {item.q}
                  <span className="text-xl text-blue-700 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </span>
              </summary>
              <p className="mt-2 text-sm text-slate-700">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <Link to="/student/check-in" className="block rounded-xl bg-taxi px-6 py-3 text-center font-semibold text-ink hover:brightness-95">
        Go to check-in
      </Link>
    </div>
  )
}
