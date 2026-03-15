import { Router } from "express";
import {user} from "../features/user/index.js"
import {journal} from "../features/journal/index.js"

export const api = () => {
    const router = Router();

    router.get("/ping", (req, res) => {
        res.send("pong");
    })

    router.use("/user", user());
    router.use("/journal", journal());

    return router;
};
