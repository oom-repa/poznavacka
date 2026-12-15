"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { resetDemoData } from "@/lib/demo-data";

/** Tlačítko „Přegenerovat demo data“ na stránce O tomto demu (jen pro přihlášené). */
export async function regenerateDemoData(): Promise<{ ok: boolean; message: string }> {
  await requireUser();
  try {
    const count = await resetDemoData();
    revalidatePath("/", "layout");
    return count
      ? { ok: true, message: "Hotovo: demo je zase ve výchozím stavu." }
      : { ok: true, message: "Demo účet zatím neexistuje, založí se s výchozími daty při prvním „Vyzkoušet jako …“." };
  } catch (error) {
    console.error("Přegenerování demo dat selhalo", error);
    return { ok: false, message: "Přegenerování se nepovedlo, zkuste to prosím znovu." };
  }
}
