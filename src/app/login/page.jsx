import LoginScreen from "../../components/auth/LoginScreen";

export const metadata = {
  title: "Sign in",
  description:
    "Access your Crypto workspace and stay ahead of the market with digital asset intelligence.",
};

const authErrorMessages = {
  confirmation:
    "We could not confirm your email link. Request a new confirmation email or sign in if you already confirmed.",
  auth: "We could not complete authentication. Please try again.",
};

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const errorCode = typeof params.error === "string" ? params.error : null;
  const initialError = errorCode
    ? authErrorMessages[errorCode] || authErrorMessages.auth
    : null;

  return (
    <LoginScreen
      initialError={initialError}
      next={typeof params.next === "string" ? params.next : "/"}
    />
  );
}
