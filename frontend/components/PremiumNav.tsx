"use client";

import { Menu, X } from "lucide-react";
import { useState } from "react";
import { TransitionLink } from "@/components/TransitionLink";

const items = [
  ["Home", "/dashboard"],
  ["Essentials", "/dashboard/essentials"],
  ["Requirements", "/dashboard/requirements"],
  ["Reviews", "/reviews"]
];

export function PremiumNav({ dark = false }: { dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const text = dark ? "text-white" : "text-gray-900";
  const hover = dark ? "hover:text-white/75" : "hover:text-gray-700";

  return (
    <nav className="mx-auto flex w-full max-w-7xl items-center justify-between px-8 py-6">
      <TransitionLink href="/" className={`text-2xl font-semibold ${text}`}>
        SkyElite
      </TransitionLink>
      <div className="hidden items-center gap-8 md:flex">
        {items.map(([label, href]) => (
          <TransitionLink key={href} href={href} className={`text-sm font-medium transition-colors ${text} ${hover}`}>
            {label}
          </TransitionLink>
        ))}
      </div>
      <button
        type="button"
        className="rounded-full bg-white/80 p-2 text-gray-900 shadow-sm backdrop-blur transition-colors hover:bg-white md:hidden"
        onClick={() => setOpen((value) => !value)}
        aria-label="Toggle menu"
      >
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>
      {open ? (
        <div className="absolute right-8 top-20 z-30 w-56 rounded-2xl bg-white/95 p-3 shadow-2xl backdrop-blur md:hidden">
          {items.map(([label, href]) => (
            <TransitionLink key={href} href={href} className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-100">
              {label}
            </TransitionLink>
          ))}
        </div>
      ) : null}
    </nav>
  );
}

