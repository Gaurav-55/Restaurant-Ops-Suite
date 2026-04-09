import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Store } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (email === "admin@restaurant.com" && password === "admin123") {
      login();
      setLocation("/dashboard");
    } else {
      setError("Invalid credentials. Try admin@restaurant.com / admin123");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-background p-4">
      <Card className="w-full max-w-md shadow-xl border-border">
        <CardHeader className="space-y-2 text-center pb-6">
          <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2">
            <Store className="w-6 h-6 text-primary" />
          </div>
          <CardTitle className="text-3xl font-bold text-foreground tracking-tight">RestaurantOS</CardTitle>
          <CardDescription className="text-base">Sign in to manage your operations</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@restaurant.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-12"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-12"
              />
            </div>
            {error && <p className="text-destructive text-sm font-medium">{error}</p>}
            <Button type="submit" className="w-full h-12 text-base font-semibold mt-2">
              Sign In
            </Button>
          </form>
          <div className="mt-6 text-center text-sm text-muted-foreground border-t pt-4">
            Demo Credentials: admin@restaurant.com / admin123
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
