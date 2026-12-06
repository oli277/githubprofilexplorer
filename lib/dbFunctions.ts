import prisma from "./prisma";

export async function addNote({title, content}: {title: string, content: string}){
    const newNote = prisma.note.create({
        data: {
            title,
            content,
        }
    })

    return newNote
}

export async function GET(){
    const notes = await prisma.note.findMany()
    return notes
}


