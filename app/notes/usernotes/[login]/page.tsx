import { GetNotesforUser } from "@/lib/dbFunctions";
import Link from "next/link";
import SearchBar from "@/app/components/SearchBar";
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server'
import { redirect } from "next/navigation";

export default async function NotesforUser({
  params,
  searchParams,
}: {
  params: Promise<{ login: string }>;
  searchParams: Promise<{ search?: string }>;
}) {
  const { login } = await params;
  const { search } = await searchParams;

  const { isAuthenticated } = getKindeServerSession()

  if(!(await isAuthenticated())){
    redirect("/api/auth/login")
  }

  const notes = await GetNotesforUser(login, search);

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Notes for {login}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              {notes.length} {notes.length === 1 ? "note" : "notes"} in your
              collection
            </p>
          </div>

          <div className="w-full sm:w-72">
            <SearchBar />
          </div>
        </header>

        {notes.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-20 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-2xl">
              📝
            </div>
            <h2 className="text-lg font-semibold text-slate-900">
              No notes yet
            </h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Your notes will appear here once you create one.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {notes.map((note) => (
              <li key={note.id}>
                <Link
                  href={`/notes/note/${note.slug}`}
                  className="group relative flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg"
                >
                  <h2 className="mb-2 text-lg font-semibold text-slate-900 transition-colors group-hover:text-indigo-600">
                    {note.title}
                  </h2>
                  <p className="line-clamp-4 text-sm leading-relaxed text-slate-600">
                    {note.content}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
