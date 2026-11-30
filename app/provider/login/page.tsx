import { redirect } from "next/navigation";

export default function ProviderLoginPage() {
  redirect("/account?mode=login&type=provider");
}
