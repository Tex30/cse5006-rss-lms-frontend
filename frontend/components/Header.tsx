// Header — assessment title bar + NavBar. Michael Teixeira.
import NavBar from "@/components/NavBar";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
      <div className="mx-auto max-w-5xl px-4 pt-2 text-center text-xs font-medium uppercase tracking-wide text-muted md:text-left">
        CSE5006 Assessment 3 — Dashboard, Observability &amp; Testing
      </div>
      <NavBar />
    </header>
  );
}
