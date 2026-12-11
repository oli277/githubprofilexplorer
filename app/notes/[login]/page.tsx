import { AddNote } from "@/lib/dbFunctions";
import { revalidatePath } from "next/cache";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";

export default async function UserNotes({
  params,
}: {
  params: Promise<{ login: string }>;
}) {
  const { login } = await params;

  const { isAuthenticated, getUser } = getKindeServerSession();
  const user = await getUser();
  const userId = user?.id;

  if (!(await isAuthenticated())) {
    redirect("/api/auth/login");
  }

  async function handleCreateNote(formData: FormData) {
    "use server";

    const title = formData.get("title") as string;
    const content = formData.get("content") as string;

    if (!userId) return;

    await AddNote({ title, content, login, userId });
    revalidatePath(`/notes/${login}`);
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 px-4 py-12">
      <div className="mx-auto w-full max-w-xl">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Notes for{" "}
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              {login}
            </span>
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Capture a thought, idea, or reminder.
          </p>
        </header>

        <form
          action={handleCreateNote}
          className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm ring-1 ring-black/[0.02] sm:p-8"
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="title"
              className="text-sm font-semibold text-slate-700"
            >
              Title
            </label>
            <input
              type="text"
              id="title"
              name="title"
              required
              placeholder="Enter post title"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="content"
              className="text-sm font-semibold text-slate-700"
            >
              Content
            </label>
            <textarea
              id="content"
              name="content"
              rows={6}
              required
              placeholder="Write your content here..."
              className="w-full resize-y rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <button
            type="submit"
            className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 hover:shadow active:scale-[0.99] focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30 disabled:opacity-60"
          >
            Add Note
          </button>
        </form>
      </div>
    </main>
  );
}
