import { Outlet } from 'react-router-dom'
import Stripe from '../components/Stripe'

// The frame around the login and register forms: a blue banner with the name, and the form on a white sheet.
export default function AuthLayout() {
  return (
    <div className="min-h-screen">
      <Stripe />
      <div className="bg-blue-900 px-4 pb-16 pt-10 text-center text-white">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">UTG Bus Queue</h1>
        <p className="mx-auto mt-2 max-w-xs text-blue-100">Check in at the station. Get your number. Board in order.</p>
      </div>
      <div className="-mt-10 px-4 pb-10">
        <div className="mx-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-lg">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
