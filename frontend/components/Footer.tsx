// Footer — name and student number on every page. Michael Teixeira.
export default function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} Michael Daniel Teixeira · Student No.{" "}
          <strong className="text-foreground">23358037</strong>
        </p>
        <p>CSE5006 — Cloud-Based Web Application, La Trobe University</p>
      </div>
    </footer>
  );
}
