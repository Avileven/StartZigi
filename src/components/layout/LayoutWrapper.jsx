"use client";

import ClientLayout from "./ClientLayout";
import Footer from "./Footer";
import Navbar from "./Navbar";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { User } from "@/api/entities";

export default function LayoutWrapper({ children }) {
  const pathname = usePathname();
  const router = useRouter();

  // [NEW] Terms of Service come first, on every page (including the home and create-venture pages,
  // which do not use ClientLayout). A signed-in user who has not accepted the terms is sent to the
  // dashboard, where the terms dialog is shown; after accepting, a user with no venture continues to
  // create one. Sign-in pages, the terms pages and public venture pages are left alone.
  useEffect(() => {
    // [NEW 2026-12-29] the Demo Lab (/lab) and its shared demos (/d/<code>) have their own sign-up and are not
    // sent to the old dashboard's terms dialog.
    const open = ["/dashboard", "/login", "/register", "/terms", "/privacypolicy", "/disclaimer", "/auth", "/reset-password", "/lab", "/d"];
    const skip =
      open.some((p) => pathname === p || pathname?.startsWith(p + "/")) ||
      pathname?.includes("venture-landing") ||
      pathname?.includes("beta-testing");
    if (skip) return;
    let cancelled = false;
    (async () => {
      try {
        const u = await User.me();
        if (!cancelled && u && !u.accepted_tos_date) router.replace(pathname?.startsWith("/arena") ? "/dashboard?next=" + encodeURIComponent(pathname) : "/dashboard");
      } catch (e) {
        // not signed in or lookup failed: leave the page as it is
      }
    })();
    return () => { cancelled = true; };
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // דפים שצריכים פוטר (דף הבית ודפי תוכן)
  const marketingPages = [
    "/",
    "/why-startzig",
    "/pricing",
    "/FounderSynergy",
    "/how-it-works",
    "/terms",
    "/privacypolicy",
    "/disclaimer",
    "/createventure",
    "/the-toolkit",
    "/ideas",
    "/blog"    
  ];

  // דפי כניסה/הרשמה - נשארים נקיים לגמרי כמו במקור (בלי לעטוף ב-DIV)
  if (pathname === "/login" || pathname === "/register") {
    return <>{children}</>;
  }

  // [NEW] The arena (/arena) and the page of each venture (/arena/<name>) are pages of their own:
  // no dashboard menu, they bring their own header.
  if (pathname === "/arena" || pathname?.startsWith("/arena/")) {
    return <>{children}</>;
  }

  // [NEW 2026-12-21] The language lab (/lab) is a full screen of its own, like the arena.
  if (pathname === "/lab" || pathname?.startsWith("/lab/")) {
    return <>{children}</>;
  }

  // [NEW 2026-12-29] A shared demo (/d/<code>) is a full screen of its own too: no dashboard, no mobile bar.
  if (pathname?.startsWith("/d/")) {
    return <>{children}</>;
  }

  // דפי שיווק - מקבלים Navbar + פוטר
  if (marketingPages.includes(pathname)) {
    return (
      <>
        <Navbar />
        <div className="pt-20">
          {children}
        </div>
        <Footer />
      </>
    );
  }

  // כל השאר (Dashboard)
  return <ClientLayout>{children}</ClientLayout>;
}
