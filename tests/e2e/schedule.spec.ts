import { createServer } from "node:http";
import { expect, test } from "@playwright/test";

test("o link de agendamento mantém a seleção até o login", async ({ page, baseURL }) => {
  const date = "2035-06-15";
  const time = "09:00";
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
    await page.goto(`${path}?date=${date}&time=09%3A00&service_ids=2`);
    await page.getByRole("button", { name: /Barbeiro teste/ }).click();
    await page.getByRole("button", { name: "Concluir agendamento" }).click();
    await expect(page).toHaveURL(/\/auth\?tab=login/);
    const redirect = new URL(page.url()).searchParams.get("redirect");
    expect(redirect).toBe(`${path}?date=${date}&time=09%3A00&service_ids=2&continue_scheduling=true`);
    const draft = await page.evaluate(() => JSON.parse(localStorage.getItem("appointmentDraft")!));
    expect(draft).toMatchObject({ serviceIds: [2], professionalId: 7, date, time });

    // Simulate a slot taken while the client was signing in.
    await page.route("**/api/auth/session", route => route.fulfill({
      json: { user: { accessToken: "local-only" }, expires: "2099-01-01T00:00:00Z" },
    }));
    let attempts = 0;
    await page.route("http://127.0.0.1:4200/webapp/appointments/", route => {
      attempts++;
      return route.fulfill({
        status: 400,
        headers: { "Access-Control-Allow-Origin": baseURL! },
        json: { professional: "Profissional indisponível para este horário." },
      });
    });
    await page.goto(redirect!);
    await page.getByRole("button", { name: "Concluir agendamento" }).click();
    const alert = page.getByRole("alert").filter({ hasText: "não está mais disponível" });
    await expect(alert.getByRole("link", { name: "Alterar horário" })).toHaveAttribute("href", "/services/2/schedule");
    await expect(alert.getByRole("link", { name: "Meus agendamentos" })).toHaveAttribute("href", "/appointments");
    expect(attempts).toBe(1);
  } finally {
    api.close();
  }
});
