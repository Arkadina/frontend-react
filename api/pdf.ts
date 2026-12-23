import chromium from "@sparticuz/chromium-min";
import { createClient } from "@supabase/supabase-js";
import puppeteer from "puppeteer-core";

import { pdfFooterTemplate, pdfHeaderTemplate, PdfTemplate, type PdfList } from "./_lib/pdfTemplate.js";

/**
 * POST /api/pdf { listId }: gera o PDF de uma lista de questões.
 *
 * Roda como função da Vercel em produção e pelo plugin `pdfApi` do vite.config.ts em
 * desenvolvimento. Usa o token de quem chamou, então o RLS do Supabase continua valendo.
 */

const CHROMIUM_PACK = "https://github.com/Sparticuz/chromium/releases/download/v131.0.1/chromium-v131.0.1-pack.tar";

const fail = (status: number, error: string) => Response.json({ error }, { status });

async function launchBrowser() {
  if (process.env.VERCEL) {
    return puppeteer.launch({
      executablePath: await chromium.executablePath(CHROMIUM_PACK),
      args: chromium.args,
      headless: true,
      defaultViewport: { width: 800, height: 600 },
    });
  }

  // Fora da Vercel, usa o Chrome instalado na máquina (ou o de CHROME_PATH).
  const executablePath = process.env.CHROME_PATH;
  return puppeteer.launch({ headless: true, ...(executablePath ? { executablePath } : { channel: "chrome" }) });
}

export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return fail(401, "User not authenticated");

  const { listId } = (await request.json().catch(() => ({}))) as { listId?: string };
  if (!listId) return fail(400, "listId is required");

  const supabase = createClient(process.env.VITE_SUPABASE_URL ?? "", process.env.VITE_SUPABASE_ANON_KEY ?? "", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser(token);
  if (!user) return fail(401, "User not authenticated");

  const { data: account } = await supabase.from("users_private").select("plan_type").eq("id", user.id).single();
  if (!account || account.plan_type === "free") return fail(403, "Plan does not include PDF");

  const { data: list } = await supabase
    .from("lists")
    .select("name, lists_answers(question_answer_created_at:created_at, ...questions(*))")
    .eq("id", listId)
    .single<PdfList>();
  if (!list) return fail(404, "List not found");
  if (!list.lists_answers?.length) return fail(404, "No questions found for this list");

  const browser = await launchBrowser();

  try {
    const page = await browser.newPage();
    await page.setContent(await PdfTemplate({ list }), { waitUntil: "load" });

    // Espera o MathJax terminar de renderizar as fórmulas e as fontes carregarem.
    await page.evaluate(async () => {
      const { MathJax } = window as unknown as { MathJax?: { typesetPromise?: () => Promise<void> } };
      await MathJax?.typesetPromise?.();
      await document.fonts.ready;
    });

    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "56px", bottom: "48px", left: "48px", right: "48px" },
      displayHeaderFooter: true,
      headerTemplate: pdfHeaderTemplate(list.name),
      footerTemplate: pdfFooterTemplate(),
    });

    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="lista.pdf"',
      },
    });
  } finally {
    await browser.close();
  }
}
