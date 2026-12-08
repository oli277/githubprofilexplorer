import prisma from "./prisma";
import { cleanQuery } from "./getQueryParams";
import { equal } from "assert";

export async function GetNotes(query?: string) {
  if (query) {
    query = cleanQuery({ query });

    const notes = await prisma.note.findMany({
      where: {
        OR: [
          { title: { contains: query } },
          { content: { contains: query } },
          { user: { contains: query } },
          { slug: { contains: query } },
        ],
      },
    });
    return notes;
  }

  const notes = await prisma.note.findMany();
  return notes;
}

export async function GetNotesforUser(login: string, search?: string) {
  login = cleanQuery({ query: login });
  if (search) {
    search = cleanQuery({ query: search });
    const notes = await prisma.note.findMany({
      where: {
        AND: [
          { user: { equals: login } },
          {
            OR: [
              { title: { contains: search } },
              { content: { contains: search } },
              { slug: { contains: search } },
            ],
          },
        ],
      },
    });

    return notes
  }

  const notes = await prisma.note.findMany({
    where: {
      user: { equals: login },
    },
  });

  return notes;
}

function creatSlug({ title }: { title: string }) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function AddNote({
  title,
  content,
  login,
}: {
  title: string;
  content: string;
  login: string;
}) {
  const newNote = await prisma.note.create({
    data: {
      title,
      slug: creatSlug({ title }),
      user: login,
      content,
    },
  });

  return newNote;
}

export async function EditNote({
  id,
  title,
  content,
}: {
  id: string;
  title?: string;
  content?: string;
}) {
  const editNote = prisma.note.update({
    where: { id: id },
    data: { title: title, content: content },
  });

  return editNote;
}

export async function DeleteNote({ id }: { id: string }) {
  const deleteNote = prisma.note.delete({
    where: { id: id },
  });

  return deleteNote;
}

export async function GetNoteBySlug({ slug }: { slug: string }) {
  const getNoteBySlug = prisma.note.findUnique({
    where: { slug: slug },
  });

  return getNoteBySlug;
}
