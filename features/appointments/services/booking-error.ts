// A failed response can arrive after the booking was saved. Do not auto-retry.
export const uncertainBooking =
  "Não foi possível verificar a confirmação. Consulte Meus agendamentos antes de tentar novamente.";

export class BookingError extends Error {
  constructor(status: number, body: unknown) {
    const fields = body && typeof body === "object" ? Object.keys(body) : [];
    const slot = fields.includes("professional") || fields.includes("date_time");
    const message = status === 409 || (status === 400 && slot)
      ? "Esse horário ou profissional não está mais disponível. Confira Meus agendamentos ou escolha outro horário."
      : status === 400 || status === 422
        ? "Revise os serviços e o horário selecionados antes de confirmar."
        : status === 403
          ? "Esta conta não tem permissão para concluir o agendamento."
          : status === 429
            ? "Muitas tentativas. Aguarde alguns minutos antes de tentar novamente."
            : uncertainBooking;
    super(message);
  }
}
