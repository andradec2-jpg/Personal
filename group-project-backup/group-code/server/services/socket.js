import { Server } from "socket.io";
import {verifyToken} from "../services/jwt.js"
// import jwt from "jsonwebtoken";
// import { verifyAccessToken } from "./routes/auth.js";
import Group from "../db/models/Group.js";

const userRoom = id => `user:${id}`;
const groupRoom = id => `chat:${id}`;

const maxTimeOut = 2 ** 31-1; 

export function notifyUsers(io, ids, event, payload = {}) {
    if (!io) {
        console.error("Missing app IO for async updates.");
        return;
    }
    for (const id of new Set(ids.map(String)))
        io.to(userRoom(id)).emit(event, payload);
}

// export function notifyChat(io, chat, event, payload = {}) {
//     notifyUsers(io, chat.members, event, { chatId: String(chat._id), ...payload });
// }
//
// export function revokeChatRoom(io, chatId) {
//     io?.in(chatRoom(chatId)).socketsLeave(chatRoom(chatId));
// }

export function attachSockets(httpServer) {
    // console.debug("[Socket.IO] Initializing");
    const io = new Server(httpServer);

    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth?.token;
            if (typeof token !== "string") throw new Error("Missing token");

            const claims = verifyToken(token);
            
            socket.data.userId = claims.userId;
            socket.data.expiresAt = claims.exp * 1000;
            next();
        } catch (err) {
            console.error("Socket auth failed:", err.message);
            next(new Error("Authentication required"));
        }
    });

    io.on("connection", socket => {
        // console.debug("[Socket.IO] Connected:", socket.id);
        socket.join(userRoom(socket.data.userId));
        const remaining = Math.min(maxTimeOut, Math.max(0, socket.data.expiresAt - Date.now()));
        const timer = setTimeout(() => {
            socket.emit("auth:expired");
            socket.disconnect(true);
        }, remaining);

        // socket.on("chat:join", async ({ chatId } = {}, ack) => {
        //     if (typeof ack !== "function") return;
        //     if (!/^[0-9a-f]{24}$/i.test(chatId || "")) return ack({ ok: false });
        //
        //     try {
        //         const chat = await Chat.findOne({ _id: chatId, active: true, members: socket.data.userId }).select("_id").lean();
        //         if (!chat) return ack({ ok: false });
        //
        //         await socket.join(chatRoom(chatId));
        //         ack({ ok: true });
        //     } catch { ack({ ok: false }); }
        // });
        //
        // socket.on("chat:leave", ({ chatId } = {}) => { if (typeof chatId === "string") socket.leave(chatRoom(chatId)); });

        socket.on("disconnect", () => {
            clearTimeout(timer);
            // console.debug("[Socket.IO] Disconnected:", reason);
        });
    });
    return io;
}
