import './App.css'

function App() {
  return (
    <main className="min-h-screen bg-slate-50">
      <nav className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <h1 className="text-xl font-bold text-indigo-600">
            Evently
          </h1>

          <div className="flex gap-4">
            <button className="rounded-lg px-4 py-2 text-slate-600 hover:bg-slate-100">
              Login
            </button>

            <button className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700">
              Get Started
            </button>
          </div>
        </div>
      </nav>

      <section className="mx-auto max-w-7xl px-6 py-24">
        <p className="mb-4 font-semibold text-indigo-600">
          YOUR NEXT EXPERIENCE STARTS HERE
        </p>

        <h2 className="max-w-3xl text-5xl font-bold tracking-tight text-slate-900">
          Discover events.
          <span className="text-indigo-600"> Book your moments.</span>
        </h2>

        <p className="mt-6 max-w-xl text-lg leading-8 text-slate-500">
          Explore upcoming events, reserve your tickets, and
          manage all your bookings in one place.
        </p>

        <button className="mt-8 rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white shadow-sm hover:bg-indigo-700">
          Explore Events
        </button>
      </section>

      <footer className="border-t border-slate-200 px-6 py-6 text-center text-sm text-slate-500">
        Evently — Event Ticket Booking System
      </footer>
    </main>
  )
}

export default App
