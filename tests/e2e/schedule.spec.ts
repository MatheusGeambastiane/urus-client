import { createServer } from "node:http";
import { expect, test } from "@playwright/test";

test("a última etapa exibe a data brasileira e preserva a seleção após o login", async ({ page, baseURL }) => {
  const date = "2026-12-24";
  const time = "16:45";
  const api = createServer((req, res) => {
    const { pathname, searchParams } = new URL(req.url!, "http://localhost");
    res.setHeader("Content-Type", "application/json");
    if (req.method === "GET" && pathname === "/webapp/services/") {
      return res.end(JSON.stringify([{ id: 2, name: "Corte teste", price: "80.00" }]));
    }
    if (req.method === "GET" && pathname === "/webapp/professional-profiles/" &&
        searchParams.get("date") === date && searchParams.get("time") === time &&
        searchParams.get("service_ids") === "2") {
      return res.end(JSON.stringify([{ id: 7, user_name: "Barbeiro teste", user_profile_pic: null }]));
    }
    res.writeHead(404).end();
  });
  await new Promise<void>((resolve, reject) => {
    api.once("error", reject).listen(4200, "127.0.0.1", resolve);
  });
  try {
    await page.route("**/*", route => new URL(route.request().url()).origin === baseURL
      ? route.continue() : route.abort());
    const path = "/services/2/schedule/professionals";
    await page.goto(`${path}?date=${date}&time=${encodeURIComponent(time)}&service_ids=2`);
    const summary = page.getByText("24/12/2026 16:45", { exact: true });
    await expect(summary).toBeVisible();
    await page.getByRole("button", { name: /Barbeiro teste/ }).click();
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
  } finally {
    api.close();
  }
});
