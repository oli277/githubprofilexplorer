import prisma from "./prisma";
import { cleanQuery } from "./getQueryParams";


export async function GetNotes(query?: string, userId?: string) {
  if (query) {
    query = cleanQuery({ query });

    const notes = await prisma.note.findMany({
      where: {
        AND: [
          {authorId: {equals: userId}},
          {
            OR: [
          { title: { contains: query } },
          { content: { contains: query } },
          { user: { contains: query } },
          { slug: { contains: query } },
        ],
          }
        ]
        
      },
    });
    return notes;
  }

  const notes = await prisma.note.findMany({
    where: {
      authorId: {equals: userId}
    }
  });
  return notes;
}

export async function GetNotesforUser(login: string, search?: string, userId?: string) {
  login = cleanQuery({ query: login });
  if (search) {
    search = cleanQuery({ query: search });
    const notes = await prisma.note.findMany({
      where: {
        AND: [
          { user: { equals: login } },
          {authorId: {equals: userId}},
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
      AND: [
        {authorId: {equals: userId}},
      {user: { equals: login }},
      ]
      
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
  userId
}: {
  title: string;
  content: string;
  login: string;
  userId: string;
}) {
  const newNote = await prisma.note.create({
    data: {
      title,
      slug: creatSlug({ title }),
      user: login,
      content,
      authorId: userId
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
