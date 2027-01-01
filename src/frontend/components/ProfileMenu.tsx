"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Gauge,
  LogOut,
  Plug,
  UserRound,
} from "lucide-react";
import { safeHttpsUrl } from "@/shared/engine";

function providerBadge(provider?: string, demo?: boolean) {
  if (demo || provider === "demo") return "Demo";
  if (provider === "google") return "Google";
  return "Email";
}

export function ProfileMenu({
  name,
  email,
  avatar,
  provider,
  demo,
  onSignOut,
}: {
  name: string;
  email?: string;
  avatar?: string;
  provider?: string;
  demo?: boolean;
  onSignOut: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const safeAvatar = safeHttpsUrl(avatar);
  const initial = (name || email || "B").trim().charAt(0).toUpperCase();
  const badge = providerBadge(provider, demo);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="profileMenu" ref={rootRef}>
      <button
        type="button"
        className="profileTrigger"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="profileAvatar" aria-hidden="true">
          {safeAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={safeAvatar} alt="" referrerPolicy="no-referrer" />
          ) : (
            initial
          )}
        </span>
        <ChevronDown size={15} className="desktop" aria-hidden="true" />
      </button>
      {open && (
        <div className="profileDropdown" role="menu">
          <div className="profileHeader">
            <strong>{name || "My profile"}</strong>
            {email && <small>{email}</small>}
            <span className="badge">{badge}</span>
          </div>
          <Link
            href="/settings/profile"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <UserRound size={15} aria-hidden="true" /> Profile & settings
          </Link>
          <Link
            href="/settings/usage"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <Gauge size={15} aria-hidden="true" /> Usage & limits
          </Link>
          <Link
            href="/integrations"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <Plug size={15} aria-hidden="true" /> Integrations
          </Link>
          <button
            type="button"
            role="menuitem"
            className="profileSignOut"
            onClick={() => {
              setOpen(false);
              void onSignOut();
            }}
          >
            <LogOut size={15} aria-hidden="true" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
