import { ProfileAnalysis } from "@/app/components/ProfileAnalysis";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ login: string }>;
}) {
  const { login } = await params;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900">@{login}</h1>
        <p className="text-sm text-zinc-500">
          AI-generated analysis of this GitHub profile.
        </p>
      </div>

      <ProfileAnalysis key={login} login={login} />
    </main>
  );
}