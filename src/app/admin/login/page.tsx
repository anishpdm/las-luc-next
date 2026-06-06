import { LoginCard } from "@/components/auth/LoginCard";

export default function AdminLoginPage() {
  return (
    <LoginCard
      role="admin"
      title="Admin Portal"
      accent="bg-brand-600"
      redirectTo="/admin/dashboard"
    />
  );
}
