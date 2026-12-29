interface HomePageProps {
  onEnter: () => void
}

export function HomePage({ onEnter }: HomePageProps) {
  return (
    <main className="home">
      <h1 className="home__title">Competitor Shows Monitor</h1>
      <button type="button" className="home__enter" onClick={onEnter}>
        Enter
      </button>
    </main>
  )
}
