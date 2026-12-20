import express, {type Express} from "express";
import cors from "cors";
import {
    authRouter,
    workspaceRouter,
    projectRouter,
    boardRouter,
    invitationRouter,
    dashboardRouter,
} from "@/routes/index.js";
import {errorHandler} from "@/middlewares/error.middleware.js";
import cookieParser from "cookie-parser";
import authMiddleware from "@/middlewares/auth.middleware.js";
import {tenantMiddleware} from "@/middlewares/tenant.middleware.js";

const app: Express = express();

/**
 * Middleware
 */
const allowedOrigins = [
    process.env.FRONTEND_URL,
    process.env.FRONTEND_DOMAIN,
    "http://localhost:5173",
].filter((origin): origin is string => Boolean(origin));

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                callback(null, true);
                return;
            }

            callback(new Error("Origin not allowed by CORS"));
        },
        credentials: true,
    }),
);
app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(express.static("public"));
app.use(cookieParser());

/**
 * Routes
 */
app.use("/auth", authRouter);
app.use("/dashboard", authMiddleware, tenantMiddleware, dashboardRouter);
app.use(
    "/workspaces",
    authMiddleware,
    tenantMiddleware,
    workspaceRouter,
    projectRouter,
    boardRouter,
    invitationRouter,
);

/**
 * Error Middleware
 */
app.use(errorHandler);

export default app;
