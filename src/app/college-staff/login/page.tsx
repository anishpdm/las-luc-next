import { LoginCard } from "@/components/auth/LoginCard";
export default function Page() {
  return (
    <LoginCard role="college_staff" title="College Staff" accent="bg-amber-600" redirectTo="/college-staff/dashboard" />
  );
}
