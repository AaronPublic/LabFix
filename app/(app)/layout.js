// Layout for all logged-in pages: checks the session and shows the navbar.
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }) {
  const user = await requireUser(); // redirects to /login if logged out

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={{ name: user.name, role: user.role }} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6">{children}</main>
      <Footer />
    </div>
  );
}
