
export default async function UserNotes({
  params,
}: {
  params: Promise<{ login: string }>;
}){
    const { login } = await params;
    return <h1>Notes for {login}</h1>
}