import Alert from '../components/Alert'

// A stand-in for screens that are built in later stages, so every menu link already works.
export default function ComingSoon({ title, stage }) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{title}</h1>
      <Alert variant="info">This screen is built in Stage {stage}.</Alert>
    </div>
  )
}
