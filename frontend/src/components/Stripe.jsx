// A thin band in the three colours of the Gambian flag. It is the one decorative element of the app: it marks the top of every screen.
export default function Stripe() {
  return (
    <div className="flex h-1.5 w-full" aria-hidden="true">
      <span className="flex-1 bg-flag" />
      <span className="flex-1 bg-blue-700" />
      <span className="flex-1 bg-leaf" />
    </div>
  )
}
