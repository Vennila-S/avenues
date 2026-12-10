"use client";

import { useAuth } from "@/lib/AuthContext";
import { MacroMentorshipBoard } from "@/components/macro-mentorship/MacroMentorshipBoard";

export default function CounsellorMacroMentorshipPage() {
  const { user } = useAuth();
  return <MacroMentorshipBoard user={user} mode="counsellor" />;
}
