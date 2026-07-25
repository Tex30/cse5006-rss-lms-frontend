"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";

interface Crumb {
  label: string;
  href?: string;
}

/**
 * Derives a breadcrumb trail from the current URL automatically. Dynamic
 * routes (e.g. /feeds/some-post-slug) pass `override` so the last crumb
 * shows the post's real title instead of its raw slug.
 */
export default function Breadcrumbs({ override }: { override?: string }) {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) return null; // nothing to show on the home page

  const crumbs: Crumb[] = [{ label: "Home", href: "/" }];
  let path = "";
  segments.forEach((seg, i) => {
    path += `/${seg}`;
    const isLast = i === segments.length - 1;
    const label =
      isLast && override
        ? override
        : seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, " ");
    crumbs.push({ label, href: isLast ? undefined : path });
  });

  return (
    <nav aria-label="Breadcrumb" className="mx-auto max-w-5xl px-4 pt-4 text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1">
        {crumbs.map((c, i) => (
          <Fragment key={i}>
            {i > 0 && <span aria-hidden="true">/</span>}
            <li>
              {c.href ? (
                <Link href={c.href} className="rounded hover:text-foreground hover:underline focus-ring">
                  {c.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-foreground">
                  {c.label}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
