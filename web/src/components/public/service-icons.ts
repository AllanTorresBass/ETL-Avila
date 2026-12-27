import {
  Activity,
  Briefcase,
  FlaskConical,
  HeartPulse,
  House,
  ScanLine,
  ShieldPlus,
  Stethoscope,
  Syringe,
  Video,
  type LucideIcon,
} from "lucide-react";

const BY_ID: Record<string, LucideIcon> = {
  "cardiology-unit": HeartPulse,
  "radiology-imaging-unit": ScanLine,
  "occupational-medicine": Briefcase,
  "radiology-services": ScanLine,
  "specialist-consultations": HeartPulse,
  "nursing-services": Syringe,
  "medical-specialties": Stethoscope,
  "covid-protocol": ShieldPlus,
  telemedicine: Video,
  "laboratory-services": FlaskConical,
  "home-consultations": House,
};

const FALLBACK: LucideIcon[] = [Stethoscope, Activity, HeartPulse, ShieldPlus];

/** CMS rows can use ids the seed does not know, so fall back by position. */
export function iconForService(id: string, index: number): LucideIcon {
  return BY_ID[id] ?? FALLBACK[index % FALLBACK.length];
}
