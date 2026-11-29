"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { firebaseAuth, firestore, isFirebaseConfigured } from "../lib/firebase/client";

export function AdminAuthGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    if (pathname === "/admin/login") return;

    const auth = firebaseAuth;
    const db = firestore;

    if (!isFirebaseConfigured || !auth || !db) {
      router.replace("/admin/login?reason=configuration");
      return;
    }

    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        if (active) {
          setAuthorized(false);
          router.replace("/admin/login");
        }
        return;
      }

      try {
        const profile = await getDoc(doc(db, "users", user.uid));
        const data = profile.data();
        const isAdmin = profile.exists() && ["admin", "admin_staff"].includes(data?.role) && data?.active === true;

        if (!active) return;

        if (isAdmin) {
          setAuthorized(true);
        } else {
          setAuthorized(false);
          await signOut(auth);
          router.replace("/admin/login?reason=forbidden");
        }
      } catch {
        if (!active) return;
        setAuthorized(false);
        router.replace("/admin/login?reason=verification");
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [pathname, router]);

  if (pathname === "/admin/login") return <>{children}</>;

  if (!authorized) {
    return (
      <main
        dir="rtl"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#F8F6F0",
          color: "#252B29",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <p role="status">جارٍ التحقق من صلاحيات الدخول...</p>
      </main>
    );
  }

  return <>{children}</>;
}
