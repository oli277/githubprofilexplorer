import prisma from "./prisma";

export async function GET() {
  const notes = await prisma.note.findMany();
  return notes;
}

export async function POST({
  title,
  content,
}: {
  title: string;
  content: string;
}) {
  const newNote = await prisma.note.create({
    data: {
      title,
      content,
    },
  });

  return newNote;
}
