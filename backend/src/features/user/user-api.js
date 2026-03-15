import {Router} from "express";
import { UserAuth } from "../../api/middlewares/auth.js";
import { ApiResponse, AsyncHandler } from "../../utils/index.js"
import { UserService } from "./user-service.js"
import { UserValidator } from "./user-validator.js"

export const user = () => {
    const router = Router();


    router.post("/register", AsyncHandler(async (req, res) => {
        const data = UserValidator.register(req.body);
        const result = await UserService.register(data);
        res.status(201).json(new ApiResponse(201, result, "User registered successfully"));
    }));

    router.post("/login", AsyncHandler(async (req, res) => {
        const data = UserValidator.login(req.body);
        const { user, accessToken, refreshToken } = await UserService.login(data);

        res.set("Authorization", `Bearer ${accessToken}`);
        res.set("Access-Control-Expose-Headers", "Authorization");

        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            maxAge: 30 * 24 * 60 * 60 * 1000,
            path: "/"
        });

        res.status(200).json(new ApiResponse(200, user, "Login successful"));
    }));

    router.get("/refresh", AsyncHandler(async (req, res) => {
        console.log(req.cookies?.refreshToken);

        const data = UserValidator.refresh({ token: req.cookies?.refreshToken });

        console.log(data);

        const accessToken = await UserService.refresh(data.token);

        res.set("Authorization", `Bearer ${accessToken}`);
        res.set("Access-Control-Expose-Headers", "Authorization");
        res.status(200).json({ success: true });
    }));

    router.get("/profile", UserAuth, AsyncHandler(async (req, res) => {
        const result = await UserService.getById(req.user._id);
        res.status(200).json(new ApiResponse(200, result, "Profile fetched"));
    }));

    router.put("/profile", UserAuth, AsyncHandler(async (req, res) => {
        const data = UserValidator.update(req.body);
        const result = await UserService.update(req.user._id, data);
        res.status(200).json(new ApiResponse(200, result, "Profile updated successfully"));
    }));

    router.put("/profile/password", UserAuth, AsyncHandler(async (req, res) => {
        const data = UserValidator.updatePassword(req.body);
        const result = await UserService.updatePassword(req.user._id, data);
        res.status(200).json(new ApiResponse(200, result, "Password changed successfully"));
    }));

    return router;
};
