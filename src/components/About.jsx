import { Award, Heart, Users, Clock } from "lucide-react";
import { Card } from "./ui/card";
const features = [
  {
    icon: Award,
    title: "Premium Quality",
    description: "Only the finest ingredients and traditional cooking methods for authentic Filipino taste."
  },
  {
    icon: Heart,
    title: "Made with Love",
    description: "Every lechon is carefully prepared with passion and dedication to perfection."
  },
  {
    icon: Users,
    title: "Family Tradition",
    description: "Recipes passed down through generations, keeping Filipino culinary heritage alive."
  },
  {
    icon: Clock,
    title: "Fresh Daily",
    description: "Prepared fresh every day with crispy skin and juicy, flavorful meat."
  }
];
const galleryImages = [
  {
    url: "/images/2020lnd.jpg",
    alt: "Our Kitchen",
    title: "Our Start"
  },
  {
    url: "/images/staff.jpg",
    alt: "Celebrations",
    title: "Our Team"
  },
  {
    url: "/images/2025lnd.jpg",
    alt: "Traditional Preparation",
    title: "The Latest of LND"
  }
];
function About() {
  return (
    <section className="py-16 bg-gradient-to-b from-background to-primary/5" id="about">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-medium mb-4">About Lechon Ni Dodong</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Serving authentic Filipino lechon with passion and tradition. Experience the perfect
            blend of crispy skin and tender, flavorful meat that has made us a local favorite.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <Card key={feature.title} className="p-6 text-center border-primary/10">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-4">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-medium mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </Card>
            );
          })}
        </div>

        <div className="mb-12">
          <Card className="p-8 max-w-3xl mx-auto border-primary/10">
            <h3 className="text-2xl font-medium mb-4 text-center">Our Story</h3>
            <p className="text-muted-foreground leading-relaxed text-center">
              Lechon Ni Dodong started as a small business by Mr. Charlex &ldquo;Dodong&rdquo;
              {" "}Chatto back in 2020. Today, we continue to honor our heritage by using only
              {" "}the finest ingredients and traditional cooking methods. Our commitment to
              {" "}quality and authenticity has made us a trusted name for celebrations,
              {" "}gatherings, and special occasions across the community. From small family
              {" "}dinners to grand fiestas, we&apos;re honored to be part of your most
              {" "}memorable moments.
            </p>
          </Card>
        </div>

        <div className="max-w-5xl mx-auto">
          <h3 className="text-2xl font-medium mb-6 text-center">Our Gallery</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {galleryImages.map((image, index) => (
              <div key={index} className="bg-white rounded-lg overflow-hidden shadow-md">
                <img src={image.url} alt={image.alt} className="w-full h-64 object-cover" />
                <div className="p-4 bg-white border-t border-primary/10">
                  <p className="font-medium text-center">{image.title}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
export {
  About
};
