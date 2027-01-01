import LoginScreen from "../../components/auth/LoginScreen";
import { getAuthQueryError, safeAuthRedirect } from "../../lib/authUtils";

export const metadata = {
  title: "Sign in",
  description:
    "Access your Crypto workspace and stay ahead of the market with digital asset intelligence.",
};

export default async function LoginPage({ searchParams = {} } = {}) {
  const params = (await searchParams) ?? {};
  const next = typeof params.next === "string" ? params.next : "/";
  const error = typeof params.error === "string" ? params.error : null;
  const requestedMode = typeof params.mode === "string" ? params.mode : "signin";
  const initialMode = ["signin", "signup", "forgot"].includes(requestedMode)
    ? requestedMode
    : "signin";

  return (
    <LoginScreen
      initialNext={safeAuthRedirect(next)}
      initialError={getAuthQueryError(error)}
      initialMode={initialMode}
      initialRecovery={params.recovery === "1"}
      initialVerified={params.verified === "1"}
    />
  );
}
