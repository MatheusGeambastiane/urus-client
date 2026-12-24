import { encode } from "next-auth/jwt";
import { createServer } from "node:http";
import { expect, test } from "@playwright/test";

const date = "2026-12-24";
const time = "16:45";

let api: ReturnType<typeof createServer>;

test.beforeEach(async ({ page, baseURL }) => {
  api = createServer((req, res) => {
    const { pathname, searchParams } = new URL(req.url!, "http://localhost");
    res.setHeader("Content-Type", "application/json");
    if (req.method === "GET" && pathname === "/webapp/appointments/recent/" &&
        req.headers.authorization?.startsWith("Bearer ")) {
      return res.end(JSON.stringify({
        count: 1, next: null, previous: null,
        results: [{
          id: 1, date_time: "2026-12-31T21:15:00-03:00", status: "agendado",
          professional_name: "Profissional de teste", price_paid: "80.00",
          services: [{ id: 2, name: "Corte de cabelo", category_name: "Cabelo" }],
        }],
      }));
    }
    if (req.method === "GET" && pathname === "/webapp/services/") {
      return res.end(JSON.stringify([
        { id: 2, name: "Corte de cabelo", price: "80.00", duration: "00:45:00" },
        { id: 3, name: "Barba", price: "40.00", duration: "00:30:00" },
      ]));
    }
    if (req.method === "GET" && pathname === "/webapp/professional-profiles/" &&
        searchParams.get("date") === date && searchParams.get("time") === time &&
        searchParams.get("service_ids") === "2") {
      return res.end(JSON.stringify(["Ricardo Silva", "Felipe Souza", "João Oliveira", "Caio Lima"]
        .map((user_name, index) => ({ id: index + 7, user_name, user_profile_pic: null }))));
    }
    res.writeHead(404).end();
  });
  await new Promise<void>((resolve, reject) => {
    api.once("error", reject).listen(4200, "127.0.0.1", resolve);
  });
  await page.route("**/*", route => new URL(route.request().url()).origin === baseURL
    ? route.continue() : route.abort());
});

test.afterEach(() => { api.close(); });

test("a última etapa exibe a data brasileira e preserva a seleção após o login", async ({ page, baseURL }) => {
  const path = "/services/2/schedule/professionals";
  await page.goto(`${path}?date=${date}&time=${encodeURIComponent(time)}&service_ids=2`);
  const summary = page.getByText("24/12/2026 16:45", { exact: true });
  await expect(summary).toBeVisible();
  await page.getByRole("button", { name: "Ricardo Silva" }).click();
  await page.getByRole("button", { name: "Concluir agendamento" }).click();
  await expect(page).toHaveURL(/\/auth\?tab=login/);
  const redirect = new URL(page.url()).searchParams.get("redirect");
  expect(redirect).toBe(`${path}?date=${date}&time=${encodeURIComponent(time)}&service_ids=2&continue_scheduling=true`);
  const draft = await page.evaluate(() => JSON.parse(localStorage.getItem("appointmentDraft")!));
  expect(draft).toMatchObject({ serviceIds: [2], professionalId: 7, date, time });

  // Simulate a slot taken while the client was signing in.
  await page.route("**/api/auth/session", route => route.fulfill({
    json: { user: { accessToken: "local-only" }, expires: "2099-01-01T00:00:00Z" },
  }));
  const attempts: unknown[] = [];
  await page.route("http://127.0.0.1:4200/webapp/appointments/", route => {
    attempts.push(route.request().postDataJSON());
    return route.fulfill({
      status: 400,
      headers: { "Access-Control-Allow-Origin": baseURL! },
      json: { professional: "Profissional indisponível para este horário." },
    });
  });
  await page.goto(redirect!);
  await expect(summary).toBeVisible();
  await page.getByRole("button", { name: "Concluir agendamento" }).click();
  const alert = page.getByRole("alert").filter({ hasText: "não está mais disponível" });
  await expect(alert.getByRole("link", { name: "Alterar horário" })).toHaveAttribute("href", "/services/2/schedule");
  await expect(alert.getByRole("link", { name: "Meus agendamentos" })).toHaveAttribute("href", "/appointments");
  expect(attempts).toHaveLength(1);
  expect(attempts[0]).toMatchObject({ date_time: "2026-12-24T16:45:00-03:00" });
});

test("a seleção e as ações cabem na tela e permitem adicionar serviço", async ({ page, baseURL }) => {
  await page.route("**/webapp/appointments/available-times/**", route => route.fulfill({
    headers: { "Access-Control-Allow-Origin": baseURL! },
    json: { slots: [time] },
  }));
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(`/services/2/schedule/professionals?date=${date}&time=${encodeURIComponent(time)}&service_ids=2`);
  const first = page.getByRole("button", { name: "Ricardo Silva" });
  const last = page.getByRole("button", { name: "Caio Lima" });
  const add = page.getByRole("button", { name: "Adicionar outro serviço" });
  const confirm = page.getByRole("button", { name: "Concluir agendamento" });
  await expect(confirm).toHaveCount(0);
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await last.press("Enter");
  await expect(first).toHaveAttribute("aria-pressed", "false");
  await expect(last).toHaveAttribute("aria-pressed", "true");
  await expect(confirm).toBeEnabled();
  await page.evaluate(() => document.fonts.ready.then(() => true));

  for (const [width, height] of [[375, 667], [320, 568], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => {
      const root = document.documentElement;
      return root.scrollWidth <= innerWidth && root.scrollHeight <= innerHeight;
    })).toBe(true);
    for (const control of [first, last, add, confirm]) {
      await expect(control).toBeInViewport({ ratio: 1 });
      await control.click({ trial: true });
    }
  }

  await page.setViewportSize({ width: 375, height: 667 });
  await add.click();
  await page.getByRole("button", { name: /Barba/ }).click();
  await expect(page.getByRole("button", { name: "Remover Barba" })).toBeVisible();
  await page.getByRole("button", { name: time }).click();
  await expect(page.getByRole("link", { name: "Selecionar profissional" }))
    .toHaveAttribute("href", /service_ids=2&service_ids=3/);
});

test.describe("Histórico em Salvador", () => {
  test.use({ timezoneId: "America/Bahia" });

  test("preserva dia e hora na virada do ano durante a hidratação", async ({ page, baseURL }) => {
    const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
    const session = await encode({
      secret: "isolated-playwright-only",
      token: { sub: "1", name: "Cliente de teste", accessToken: `test.${payload}.test` },
    });
    await page.context().addCookies([
      { name: "next-auth.session-token", value: session, url: baseURL! },
    ]);

    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (message.type() === "error" && /hydrat|React error/i.test(message.text())) {
        errors.push(message.text());
      }
    });

    const response = await page.goto("/appointments");
    const serverText = await page.evaluate(html =>
      new DOMParser().parseFromString(html, "text/html").querySelector("article p")?.textContent,
      await response!.text(),
    );
    // Opening the dialog proves React has attached the event handlers.
    await page.getByRole("button", { name: "Editar atendimento" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    const expected = "31 de dez. 21:15";
    expect.soft(serverText).toBe(expected);
    await expect(page.locator("article p").first()).toHaveText(expected);
    expect(errors).toEqual([]);
  });
});
