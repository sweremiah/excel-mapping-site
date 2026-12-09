import type { Metadata } from "next";
import { MapperStudio } from "@/components/MapperStudio";

export const metadata: Metadata = {
  title: "Studio — Excel Map Studio",
  description:
    "Visually map headers and continuous tables on spreadsheets in your browser and export validated excel-mapping JSON configs.",
};

export default function StudioPage() {
  return <MapperStudio />;
}
