import { createHash, randomBytes } from "node:crypto";
import { Router, type ErrorRequestHandler } from "express";
import prisma from "../prisma/prisma";

const router = Router();
const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const fields = { id: true, text: true, answer: true };

function readText(value: unknown, limit: number) {
    if (typeof value !== "string") return "";
    const text = value.trim();
    return text.length <= limit ? text : "";
}

router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

router.post("/", async (req, res) => {
    const name = readText(req.body?.name, 80);
    if (!name) return res.status(400).json({ message: "Enter a class name of up to 80 characters." });
    const token = randomBytes(32).toString("base64url");
    const code = randomBytes(5).toString("hex").toUpperCase();
    await prisma.classBox.create({ data: { code, name, teacherKey: hash(token) } });
    return res.status(201).json({ code, token });
});

router.get("/:code", async (req, res) => {
    const box = await prisma.classBox.findUnique({
        where: { code: req.params.code },
        select: { name: true, questions: {
            where: { answer: { not: null } }, orderBy: { id: "desc" }, select: fields,
        } },
    });
    if (!box) return res.status(404).json({ message: "Class not found. Check the class code." });
    return res.json(box);
});

router.post("/:code/questions", async (req, res) => {
    const text = readText(req.body?.text, 500);
    if (!text) return res.status(400).json({ message: "Enter a question of up to 500 characters." });
    const box = await prisma.classBox.findUnique({ where: { code: req.params.code }, select: { code: true } });
    if (!box) return res.status(404).json({ message: "Class not found." });
    await prisma.classQuestion.create({ data: { boxCode: box.code, text } });
    return res.status(201).json({ submitted: true });
});

router.use("/:code/teacher", async (req, res, next) => {
    const token = /^Bearer ([\w-]{43})$/.exec(req.get("authorization") ?? "")?.[1];
    const box = token && await prisma.classBox.findFirst({
        where: { code: req.params.code, teacherKey: hash(token) }, select: { name: true },
    });
    if (!box) return res.status(403).json({ message: "Open the private teacher link for this class." });
    res.locals.className = box.name;
    next();
});

router.get("/:code/teacher", async (req, res) => {
    const questions = await prisma.classQuestion.findMany({
        where: { boxCode: req.params.code }, orderBy: { id: "desc" }, select: fields,
    });
    return res.json({ name: res.locals.className, questions });
});

router.put("/:code/teacher/:id", async (req, res) => {
    const answer = readText(req.body?.answer, 2000);
    const id = Number(req.params.id);
    if (!answer) return res.status(400).json({ message: "Enter an answer of up to 2,000 characters." });
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) return res.sendStatus(404);
    const result = await prisma.classQuestion.updateMany({
        where: { id, boxCode: req.params.code, answer: null }, data: { answer },
    });
    if (!result.count) return res.status(409).json({ message: "This question is no longer pending. Refresh the inbox." });
    return res.json({ published: true });
});

const handleError: ErrorRequestHandler = (_error, _req, res, _next) => {
    res.status(500).json({ message: "The question box is unavailable. Please try again." });
};
router.use(handleError);
export default router;
