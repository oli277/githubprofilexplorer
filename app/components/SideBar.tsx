"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { label: "Home", href: "/" },
  { label: "Compare Users", href: "/compare" },
  { label: "Notes", href: "/notes" },
];

type NavListProps = {
  activePath: string | null;
  onNavigate: () => void;
};

function NavList({ activePath, onNavigate }: NavListProps) {
  return (
    <ul className="flex flex-col gap-1">
      {links.map(({ label, href }) => {
        const active = activePath === href;

        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`block rounded-lg px-4 py-3 text-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-100 ${
                active
                  ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-white"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white"
              }`}
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ActiveNavList({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  return <NavList activePath={pathname} onNavigate={onNavigate} />;
}

export default function SideBar() {

  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="site-sidebar"
        className="fixed left-4 top-4 z-50 flex size-11 flex-col items-center justify-center gap-1.5 rounded-lg bg-zinc-900 text-white shadow-md transition-colors hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300 dark:focus-visible:outline-zinc-100"
      >
        <span
          className={`block h-0.5 w-5 rounded-full bg-current transition-transform duration-300 motion-reduce:transition-none ${
            open ? "translate-y-2 rotate-45" : ""
          }`}
        />
        <span
          className={`block h-0.5 w-5 rounded-full bg-current transition-opacity duration-300 motion-reduce:transition-none ${
            open ? "opacity-0" : "opacity-100"
          }`}
        />
        <span
          className={`block h-0.5 w-5 rounded-full bg-current transition-transform duration-300 motion-reduce:transition-none ${
            open ? "-translate-y-2 -rotate-45" : ""
          }`}
        />
      </button>

      <div
        onClick={close}
        aria-hidden="true"
        className={`fixed inset-0 z-30 bg-black/40 transition-opacity duration-300 motion-reduce:transition-none ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <nav
        id="site-sidebar"
        aria-label="Main navigation"
        inert={!open}
        className={`fixed inset-y-0 left-0 z-40 w-72 max-w-[85vw] bg-white px-4 pb-8 pt-24 shadow-xl transition-transform duration-300 ease-out motion-reduce:transition-none dark:bg-zinc-950 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Suspense fallback={<NavList activePath={null} onNavigate={close} />}>
          <ActiveNavList onNavigate={close} />
        </Suspense>
      </nav>
    </>
  );
}
