import { LINK_ERRORS } from "@/lib/auth/messages";
import { safeNext } from "@/lib/auth/routes";
import LoginForm from "./LoginForm";

export const metadata = { title: "Sign in: Tally" };

export default function LoginPage({
  searchParams,
}: {
  searchParams: { next?: string; error?: string };
}) {
  const notice = searchParams.error ? LINK_ERRORS[searchParams.error] : undefined;
  return <LoginForm next={safeNext(searchParams.next)} notice={notice} />;
}
