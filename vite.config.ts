import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { defineConfig, loadEnv, type Plugin } from "vite";

/** Serve a função api/pdf.ts em `npm run dev`; em produção quem roda é a Vercel. */
function pdfApi(env: Record<string, string>): Plugin {
  return {
    name: "pdf-api",
    configureServer(server) {
      server.middlewares.use("/api/pdf", async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end();
          return;
        }

        try {
          Object.assign(process.env, env);
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);

          const { POST } = (await server.ssrLoadModule("/api/pdf.ts")) as {
            POST: (request: Request) => Promise<Response>;
          };
          const response = await POST(
            new Request("http://localhost/api/pdf", {
              method: "POST",
              headers: { authorization: req.headers.authorization ?? "", "content-type": "application/json" },
              body: Buffer.concat(chunks),
            }),
          );

          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (error) {
          console.error("Erro ao gerar PDF:", error);
          res.statusCode = 500;
          res.end();
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), pdfApi(loadEnv(mode, process.cwd()))],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
}));
