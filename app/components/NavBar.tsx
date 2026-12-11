import { Suspense } from "react";
import Link from "next/link";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { LoginLink, LogoutLink } from "@kinde-oss/kinde-auth-nextjs/components";

async function AuthButtons() {
  const { isAuthenticated, getUser } = getKindeServerSession();
  const isLoggedIn = await isAuthenticated();
  const user = await getUser();

  if (isLoggedIn) {
    return (
      <>
        <span className="text-sm text-gray-600">
          {user?.given_name || user?.email}
        </span>
        <LogoutLink className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700">
          Log out
        </LogoutLink>
      </>
    );
  }

  return (
    <LoginLink className="px-4 py-2 text-sm font-medium text-white bg-black rounded-md hover:bg-gray-800">
      Log in
    </LoginLink>
  );
}

export default function Navbar() {
  return (
    <nav className="flex items-center justify-between px-6 py-4 bg-white border-b border-gray-200">
      <Link href="/" className="text-xl font-bold text-gray-900">
        
      </Link>

      <div className="flex items-center gap-4">
        <Suspense fallback={<div className="w-20 h-9 bg-gray-100 rounded-md animate-pulse" />}>
          <AuthButtons />
        </Suspense>
      </div>
    </nav>
  );
}
