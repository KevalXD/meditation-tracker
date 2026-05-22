import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">Sign in</h1>
      <Card>
        <Suspense fallback={<p>Loading...</p>}>
          <LoginForm />
        </Suspense>
      </Card>
    </div>
  );
}
