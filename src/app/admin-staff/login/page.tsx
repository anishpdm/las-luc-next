import { LoginCard } from "@/components/auth/LoginCard";
export default function Page() {
  return (
    <LoginCard role="admin_staff" title="Admin Staff" accent="bg-emerald-600" redirectTo="/admin-staff/dashboard" />
  );
}
