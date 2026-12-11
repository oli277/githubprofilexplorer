import { GetNoteBySlug, EditNote, DeleteNote } from "@/lib/dbFunctions";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import DeleteNoteButton from "@/app/components/DeleteNoteButton";
import { getKindeServerSession } from '@kinde-oss/kinde-auth-nextjs/server'

export default async function NotePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const { isAuthenticated} = getKindeServerSession()

  if(!(await isAuthenticated())){
    redirect("/api/auth/login")
  }

  const NoteToDisplay = await GetNoteBySlug({ slug });
  if (!NoteToDisplay) notFound();

  async function handleEdit(formData: FormData) {
    "use server";

    const title = formData.get("title") as string;
    const content = formData.get("content") as string;

    if (!NoteToDisplay) notFound();

    await EditNote({ id: NoteToDisplay.id, title, content });

    revalidatePath("/notes");
    revalidatePath("/notes/[slug]", "page");
    redirect("/notes");
  }

  async function handleDelete() {
    "use server";

    if (!NoteToDisplay) notFound();

    await DeleteNote({ id: NoteToDisplay.id });

    revalidatePath("/notes");
    redirect("/notes");
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 px-4 py-12">
      <div className="mx-auto w-full max-w-xl">
        <form
          action={handleEdit}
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
              defaultValue={NoteToDisplay.title}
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
              defaultValue={NoteToDisplay.content ?? ""}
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
            Save updates
          </button>
        </form>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <form action={handleDelete}>
            <DeleteNoteButton />
          </form>

          <Link
            href="/notes"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 hover:shadow active:scale-[0.99] focus:outline-none focus-visible:ring-4 focus-visible:ring-green-500/30"
          >
            Back to Notes
          </Link>

          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700 hover:shadow active:scale-[0.99] focus:outline-none focus-visible:ring-4 focus-visible:ring-purple-500/30"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
