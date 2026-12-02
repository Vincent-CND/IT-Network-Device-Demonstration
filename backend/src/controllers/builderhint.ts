import prisma from "../prisma/prisma";
import { Response,Request } from "express";

interface builder {
    hint: string
}

export const listBuilderHints = async (_req: Request, res: Response): Promise<void> => {
    try {
        const hints = await prisma.builder_hint.findMany({
            select: { id: true },
            orderBy: { id: "asc" }
        })
        res.json(hints)
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: "Error from server" })
    }
}

export const builderHint = async(req: Request,res: Response) : Promise<void> => {
    const {id} = req.params
    console.log(id)

    try {
        const queryHint = Number(id)
        const data: builder | null = await prisma.builder_hint.findFirst({
            where: {id : queryHint}
        }) 
        if(data) {
            res.json({message: data.hint})
        } else {
            res.json({message: "There are no more hint"})
        }
    } catch (error) {
        console.log(error)
        res.status(500).json({message: "Error from server"})
    }
}
