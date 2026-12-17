import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, projectRoot, "");

  return {
    plugins: [react()],
    envDir: projectRoot,
    server: {
      port: Number(env.VITE_DEFAULT_PORT),
      proxy: {
        // "/": { // enhancement: home page (about + login buttons)
        //   target: env.HOST_URI,
        //   changeOrigin: true,
        // },
        "/auth": {
          target: env.HOST_URI,
          changeOrigin: true,
        },
        "/group": {
          target: env.HOST_URI,
          changeOrigin: true,
        },
        "/user": {
          target: env.HOST_URI,
          changeOrigin: true,
        },
         "/socket.io": {
          target: env.HOST_URI,
          ws: true,
          changeOrigin: true
         },
      },
    },
  };
});

