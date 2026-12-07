import prisma from "./prisma";

export async function GetNotes() {
  const notes = await prisma.note.findMany();
  return notes;
}

function creatSlug({title}:{title:string}){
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
}: {
  title: string;
  content: string;
}) {
  const newNote = await prisma.note.create({
    data: {
      title,
      slug: creatSlug({title}),
      content,
    },
  });

  return newNote;
}

export async function EditNote({id, title, content}:{id:string, title?:string, content?:string}){
  const editNote = prisma.note.update({
    where: {id: id},
    data:{title: title, content: content}
  })

  return editNote
}

export async function DeleteNote({id}:{id: string}) {
  const deleteNote = prisma.note.delete({
    where: {id: id}
  })

  return deleteNote
}

export async function GetNoteBySlug({slug}:{slug: string}){
  const getNoteBySlug = prisma.note.findUnique({
    where: {slug: slug}
  })

  return getNoteBySlug
}