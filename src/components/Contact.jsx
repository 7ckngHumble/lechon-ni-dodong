import { Phone, Mail, MapPin, Clock, Facebook, MessageCircle } from "lucide-react";
import { Card } from "./ui/card";
const contactInfo = [
  {
    icon: Phone,
    title: "Phone",
    info: "+63 912 345 6789",
    link: "tel:+639123456789"
  },
  {
    icon: MessageCircle,
    title: "WhatsApp",
    info: "+63 912 345 6789",
    link: "https://wa.me/639123456789"
  },
  {
    icon: Mail,
    title: "Email",
    info: "lechonnidodong@gmail.com",
    link: "mailto:dodongcatering@gmail.com"
  },
  {
    icon: MapPin,
    title: "Location",
    info: "Bonifacio, Misamis Occidental, Philippines",
    link: "#"
  }
];
const hours = [
  { day: "Monday - Friday", time: "8:00 AM - 8:00 PM" },
  { day: "Saturday", time: "8:00 AM - 9:00 PM" },
  { day: "Sunday", time: "9:00 AM - 7:00 PM" }
];
function Contact() {
  return (
    <section className="py-16 bg-background" id="contact">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-medium mb-4">Get in Touch</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Ready to order? Have questions? We're here to help! Reach out to us through any of
            the channels below and we'll get back to you as soon as possible.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {contactInfo.map((contact) => {
            const Icon = contact.icon;

            return (
              <Card key={contact.title} className="p-6 h-full border-primary/10">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-4">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-medium mb-2">{contact.title}</h3>
                <a href={contact.link} className="text-sm text-muted-foreground">
                  {contact.info}
                </a>
              </Card>
            );
          })}
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <Card className="p-6 border-primary/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10">
                <Clock className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-medium">Business Hours</h3>
            </div>
            <div className="space-y-3">
              {hours.map((schedule) => (
                <div key={schedule.day} className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{schedule.day}</span>
                  <span className="font-medium">{schedule.time}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6 border-primary/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10">
                <Facebook className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-medium">Follow Us</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Stay updated with our latest offerings, promos, and special events!
            </p>
            <div className="flex flex-col gap-2">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 p-3 border border-primary/20 rounded-lg text-sm"
              >
                <Facebook className="h-4 w-4" />
                Facebook: @LechonNiDodong
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 p-3 border border-primary/20 rounded-lg text-sm"
              >
                <MessageCircle className="h-4 w-4" />
                Instagram: @lechon_ni_dodong
              </a>
            </div>
          </Card>
        </div>

        <div className="mt-8">
          <Card className="p-6 max-w-2xl mx-auto bg-primary/5 border-primary/20">
            <p className="text-sm font-medium text-primary mb-2 text-center">
              📢 Advance Orders Required
            </p>
            <p className="text-sm text-muted-foreground text-center">
              To ensure the freshest quality, we require at least 2 days advance notice for all
              orders. For large events and celebrations, please contact us at least 1 week in
              advance.
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}
export {
  Contact
};

