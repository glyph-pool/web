import type { Metadata } from "next";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "Create an account · Glyph Pool",
  description: "Create a Glyph Pool account with a username and password.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
