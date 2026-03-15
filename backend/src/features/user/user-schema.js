import { z } from "zod";

const BaseSchema = {
    fullName: z.string().min(3, "Name must be at least 3 characters long"),
    email: z.email("Invalid email"),
    password: z.string().min(8, 'Password must be at least 8 characters')
        .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
        .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
        .regex(/[0-9]/, 'Password must contain at least one number'),
    status: z.enum(["ACTIVE", "INACTIVE"]),
    token: z.string(),
    id: z.string(),
};

export const UserSchema = {
    register: z.object({
        fullName: BaseSchema.fullName,
        email: BaseSchema.email,
        password: BaseSchema.password,
    }),

    login: z.object({
        email: BaseSchema.email,
        password: BaseSchema.password,
    }),

    refresh: z.object({
        token: BaseSchema.token,
    }),

    updatePassword: z.object({
        oldPassword: BaseSchema.password,
        newPassword: BaseSchema.password,
    }),

    update: z.object({
        id: BaseSchema.id.optional(),
        status: BaseSchema.status.optional(),
        email: BaseSchema.email.optional(),
        fullName: BaseSchema.fullName.optional(),
    }).refine(
        (data) =>
            Object.values(data).some((value) => value !== undefined),
        {
            message: "At least one field must be provided for update",
        }
    ).refine(
        ({ id, status }) =>
            (id && status) || (!id && !status),
        {
            message: "id and status must be provided together",
            path: ["status"],
        }
    )
};
