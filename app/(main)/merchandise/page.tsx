import type { Metadata } from "next";
import { Merchandise } from "@/components/sections/service-page";

export const metadata: Metadata = {
  title: "Merchandise | Cloud Nexus",
  description: "Explore the Cloud Nexus merchandise collection.",
};

export default function MerchandisePage() {
  return <Merchandise />;
}
