"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { MouseEvent, ReactNode, useState } from "react";
import { Plane } from "lucide-react";

type TransitionLinkProps = {
  href: string;
  className?: string;
  children: ReactNode;
};

export function TransitionLink({ href, className, children }: TransitionLinkProps) {
  const router = useRouter();
  const [flying, setFlying] = useState(false);

  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    setFlying(true);
    window.setTimeout(() => router.push(href), 780);
  }

  return (
    <>
      {flying ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#202A36]/90 backdrop-blur-md">
          <Plane className="plane-fly text-white" size={72} />
        </div>
      ) : null}
      <Link href={href} onClick={navigate} className={className}>
        {children}
      </Link>
    </>
  );
}

