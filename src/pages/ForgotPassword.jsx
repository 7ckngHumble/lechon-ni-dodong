import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Alert, AlertDescription } from "../components/ui/alert";
import { Mail, ArrowLeft } from "lucide-react";
import { requestJson } from "../lib/api";
import logoImage from "../assets/589708e1c77a63b45d95b54bc0b0c219fd848f71.png";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { response, data: payload } = await requestJson("/api/auth/forgot-password.php", {
        method: "POST",
        body: JSON.stringify({ email })
      });

      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Unable to send reset email.");
      }

      setIsSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send reset email.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-white to-primary/10 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="p-8">
          <div className="flex flex-col items-center mb-8">
            <div className="mb-4">
              <img src={logoImage} alt="Lechon Ni Dodong" className="w-48 h-48 object-contain" />
            </div>
            <h1 className="text-3xl font-medium text-primary mb-2">Forgot Password?</h1>
            <p className="text-sm text-muted-foreground text-center">
              Enter your email address and we&apos;ll send you a reset link.
            </p>
          </div>

          {error ? (
            <Alert className="mb-6 border-red-200 bg-red-50">
              <AlertDescription className="text-red-700">{error}</AlertDescription>
            </Alert>
          ) : null}

          {!isSubmitted ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="border-primary/20 focus:border-primary pl-10"
                  />
                </div>
              </div>
              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 text-white"
                size="lg"
                disabled={loading}
              >
                {loading ? "Sending..." : "Send Reset Link"}
              </Button>
            </form>
          ) : (
            <div className="space-y-6">
              <Alert className="bg-green-50 border-green-200">
                <Mail className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  If the email exists, we sent a password reset link to <strong>{email}</strong>.
                  Please check your inbox.
                </AlertDescription>
              </Alert>
              <Button
                onClick={() => setIsSubmitted(false)}
                variant="outline"
                className="w-full border-primary/20 text-primary hover:bg-primary/5"
                size="lg"
              >
                Try Another Email
              </Button>
            </div>
          )}

          <div className="mt-6">
            <Link
              to="/"
              className="flex items-center justify-center text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Login
            </Link>
          </div>
        </Card>

        <p className="text-center text-sm text-muted-foreground mt-6">
          {"\u00A9"} 2025 Lechon Ni Dodong. All rights reserved.
        </p>
      </div>
    </div>
  );
}

export default ForgotPassword;
