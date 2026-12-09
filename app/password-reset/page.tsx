import { PasswordResetScreen } from "@/features/auth/components/password-reset-screen";

export default function PasswordResetPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col gap-8 px-4 pb-28 pt-8 md:px-8 md:pb-16 md:pt-12">
      <PasswordResetScreen />
    </main>
  );
}
