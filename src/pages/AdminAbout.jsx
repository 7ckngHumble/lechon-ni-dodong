import { useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { Card } from "../components/ui/card";
import { Code, Linkedin, Github, Mail, Globe, Calendar, GraduationCap, School, Phone } from "lucide-react";

function AdminAbout() {
  const [photoError, setPhotoError] = useState(false);
  const developerPhoto = "/images/melvin-profile.jpg";

  return (
    <AdminLayout>
      <div className="p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-medium text-foreground mb-2">About</h1>
          <p className="text-muted-foreground">Developer and system information</p>
        </div>

        <Card className="p-6 mb-6">
          <h2 className="text-2xl font-medium text-foreground mb-4">System Information</h2>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Code className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium text-foreground">Application Name</p>
                <p className="text-muted-foreground">Lechon Ni Dodong Ordering and Management System</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Code className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium text-foreground">Version</p>
                <p className="text-muted-foreground">1.0.0</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Code className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium text-foreground">Release Date</p>
                <p className="text-muted-foreground">April 2026</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Code className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium text-foreground">Technology Stack</p>
                <p className="text-muted-foreground">React, JavaScript, Tailwind CSS, React-Router-Dom, PHP, MySQL</p>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-8 mb-6">
          <h2 className="text-2xl font-medium text-foreground mb-4">Developer Information</h2>
          <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-5 items-start">
            <div className="rounded-3xl border border-border bg-muted/10 p-5 shadow-sm">
              <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-orange-600 shadow-lg">
                <div className="aspect-[4/5] flex items-center justify-center">
                  {!photoError ? (
                    <img
                      src={developerPhoto}
                      alt="Melvin Espegadera"
                      className="w-full h-full object-cover"
                      onError={() => setPhotoError(true)}
                    />
                  ) : (
                    <span className="text-6xl font-medium text-white">ME</span>
                  )}
                </div>
              </div>
              <div className="mt-5 space-y-4">
                <div>
                  <h3 className="text-2xl font-medium text-foreground">Melvin Espegadera</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Full-stack developer of the Lechon Ni Dodong Ordering and Management System.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  <div className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
                    <Calendar className="w-5 h-5 flex-shrink-0 text-primary" />
                    <span>May 31, 2005</span>
                  </div>
                  <a
                    href="tel:09052169299"
                    className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-3 text-sm text-muted-foreground transition-colors hover:text-primary hover:border-primary/30 hover:bg-primary/5"
                  >
                    <Phone className="w-5 h-5 flex-shrink-0 text-primary" />
                    <span className="break-all">09052169299</span>
                  </a>
                  <a
                    href="mailto:espegaderamelvin@gmail.com"
                    className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-3 text-sm text-muted-foreground transition-colors hover:text-primary hover:border-primary/30 hover:bg-primary/5"
                  >
                    <Mail className="w-5 h-5 flex-shrink-0 text-primary" />
                    <span className="break-all">espegaderamelvin@gmail.com</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="min-w-0 space-y-5">
              <div className="rounded-3xl border border-border bg-muted/10 p-6">
                <h4 className="text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground mb-4">
                  Education
                </h4>
                <div className="grid grid-cols-1 gap-3">
                  <div className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-4 text-muted-foreground">
                    <School className="w-5 h-5 flex-shrink-0 text-primary" />
                    <span className="break-words">
                      Northwestern Mindanao State College of Science and Technology (NMSCST)
                    </span>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-4 text-muted-foreground">
                    <GraduationCap className="w-5 h-5 flex-shrink-0 text-primary" />
                    <span className="break-words">BS Information Technology</span>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-muted/10 p-6">
                <h4 className="text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground mb-4">
                  Contact & Links
                </h4>
                <div className="grid grid-cols-1 gap-3">
                  <a
                    href="https://github.com/7ckngHumble"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-4 text-muted-foreground transition-colors hover:text-primary hover:border-primary/30 hover:bg-primary/5"
                  >
                    <Github className="w-5 h-5 flex-shrink-0 text-primary" />
                    <span className="break-all">github.com/7ckngHumble</span>
                  </a>
                  <a
                    href="https://www.linkedin.com/in/MelvinTheGreat"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-4 text-muted-foreground transition-colors hover:text-primary hover:border-primary/30 hover:bg-primary/5"
                  >
                    <Linkedin className="w-5 h-5 flex-shrink-0 text-primary" />
                    <span className="break-all">linkedin.com/in/MelvinTheGreat</span>
                  </a>
                  <a
                    href="https://7cknghumble.github.io/melvinespegadera-portfolio/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-4 text-muted-foreground transition-colors hover:text-primary hover:border-primary/30 hover:bg-primary/5"
                  >
                    <Globe className="w-5 h-5 flex-shrink-0 text-primary" />
                    <span className="break-all">7cknghumble.github.io/melvinespegadera-portfolio/</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-2xl font-medium text-foreground mb-4">Platform Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-medium text-blue-900 mb-2">Customer Portal</h3>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>{"\u2022"} Browse and order lechon products</li>
                <li>{"\u2022"} Customize orders with multiple options</li>
                <li>{"\u2022"} Track order history</li>
                <li>{"\u2022"} Manage personal profile</li>
              </ul>
            </div>
            <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <h3 className="font-medium text-orange-900 mb-2">Staff Portal</h3>
              <ul className="text-sm text-orange-700 space-y-1">
                <li>{"\u2022"} Manage incoming orders</li>
                <li>{"\u2022"} Update order status</li>
                <li>{"\u2022"} Add and edit products</li>
                <li>{"\u2022"} View order analytics</li>
              </ul>
            </div>
            <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
              <h3 className="font-medium text-purple-900 mb-2">Admin Portal</h3>
              <ul className="text-sm text-purple-700 space-y-1">
                <li>{"\u2022"} Full user management</li>
                <li>{"\u2022"} Staff account management</li>
                <li>{"\u2022"} System oversight and control</li>
                <li>{"\u2022"} Access to all platform data</li>
              </ul>
            </div>
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <h3 className="font-medium text-green-900 mb-2">Core Features</h3>
              <ul className="text-sm text-green-700 space-y-1">
                <li>{"\u2022"} Multi-role authentication system</li>
                <li>{"\u2022"} Real-time order tracking</li>
                <li>{"\u2022"} Responsive design for all devices</li>
                <li>{"\u2022"} Intuitive user interfaces</li>
              </ul>
            </div>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}

export default AdminAbout;
