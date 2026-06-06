import { LoginCard } from "@/components/auth/LoginCard";
export default function Page() {
  return (
    <LoginCard role="student" title="Student" accent="bg-indigo-600" redirectTo="/student/dashboard" />
  );
}
