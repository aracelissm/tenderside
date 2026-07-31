# TenderSide MVP – Code Implementations

Key production-ready code snippets discussed and refined during the MVP build.

---

## 1. Email – Waitlist Confirmation (Resend)

**File:** `lib/email/waitlist.ts`

```ts
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendWaitlistConfirmation(email: string, name?: string) {
  const { data, error } = await resend.emails.send({
    from: "TenderSide <hello@tenderside.com>", // use your verified domain
    to: email,
    subject: "You're on the list — TenderSide",
    html: `
      <div style="background-color:#0B0B0D; color:#F2EAD7; font-family:Georgia, 'Times New Roman', serif; padding:48px 24px; max-width:520px; margin:0 auto;">
        
        <!-- Official Logo -->
        <div style="text-align:center; margin-bottom:40px;">
          <img 
            src="https://your-domain.com/logos/Tenderside-Logo.png" 
            alt="TenderSide" 
            width="72" 
            style="display:block; margin:0 auto 16px;"
          />
        </div>

        <p style="font-size:18px; line-height:1.5; margin-bottom:20px; text-align:center;">
          ${name ? `Hi ${name},` : "Hi,"}
        </p>

        <p style="font-size:16px; line-height:1.65; color:#E8E0D5; margin-bottom:18px; text-align:center;">
          You’re officially on the waitlist.
        </p>

        <p style="font-size:16px; line-height:1.65; color:#E8E0D5; margin-bottom:18px; text-align:center;">
          We’re building something quiet and meaningful — a way to turn what you feel into words the people you love can finally understand.
        </p>

        <p style="font-size:16px; line-height:1.65; color:#E8E0D5; margin-bottom:36px; text-align:center;">
          We’ll only email you when it truly matters.
        </p>

        <p style="font-size:14px; color:#A8A8A8; text-align:center; margin-top:40px;">
          With care,<br/>
          The TenderSide team
        </p>

        <div style="margin-top:48px; padding-top:28px; border-top:1px solid #1F1F1F; text-align:center;">
          <p style="font-size:12px; color:#666666; letter-spacing:0.5px;">
            Where you can be fully you.
          </p>
        </div>
      </div>
    `,
  });

  if (error) {
    console.error("Resend error:", error);
    throw new Error("Failed to send confirmation email");
  }

  return data;
}
```

---

## 2. Waitlist Server Action

**File:** `app/actions/waitlist.ts`

```ts
"use server";

import { createClient } from "@/lib/supabase/server";
import { sendWaitlistConfirmation } from "@/lib/email/waitlist";
import { z } from "zod";

const schema = z.object({
  email: z.string().email("Please enter a valid email"),
  name: z.string().optional(),
});

export async function joinWaitlist(formData: FormData) {
  const raw = {
    email: formData.get("email") as string,
    name: (formData.get("name") as string) || undefined,
  };

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message };
  }

  const { email, name } = parsed.data;

  try {
    const supabase = await createClient();

    const { error: dbError } = await supabase
      .from("waitlist")
      .insert({ email, name: name || null });

    if (dbError) {
      if (dbError.code === "23505") {
        return { success: true, message: "You're already on the list." };
      }
      console.error("DB error:", dbError);
      return { success: false, error: "Something went wrong. Please try again." };
    }

    await sendWaitlistConfirmation(email, name);

    return { success: true, message: "You're on the list. Check your inbox." };
  } catch (err) {
    console.error(err);
    return { success: false, error: "Something went wrong. Please try again." };
  }
}
```

---

## 3. Waitlist Form Component

**File:** `components/WaitlistForm.tsx`

```tsx
"use client";

import { useState } from "react";
import { joinWaitlist } from "@/app/actions/waitlist";

export default function WaitlistForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(formData: FormData) {
    setStatus("loading");
    setMessage("");

    const result = await joinWaitlist(formData);

    if (result.success) {
      setStatus("success");
      setMessage(result.message || "You're on the list.");
    } else {
      setStatus("error");
      setMessage(result.error || "Something went wrong.");
    }
  }

  if (status === "success") {
    return (
      <div className="text-center py-8">
        <p className="text-[#D4AF37] font-medium text-lg mb-2">You’re on the list</p>
        <p className="text-[#A8A8A8] text-sm">{message}</p>
      </div>
    );
  }

  return (
    <form action={handleSubmit} className="w-full max-w-md mx-auto space-y-4">
      <div>
        <input
          type="text"
          name="name"
          placeholder="Your name (optional)"
          className="w-full bg-[#141414] border border-[#2A2A2A] focus:border-[#D4AF37] rounded-xl px-5 py-3.5 text-[#F2EAD7] placeholder:text-[#666] outline-none transition"
        />
      </div>

      <div>
        <input
          type="email"
          name="email"
          required
          placeholder="you@email.com"
          className="w-full bg-[#141414] border border-[#2A2A2A] focus:border-[#D4AF37] rounded-xl px-5 py-3.5 text-[#F2EAD7] placeholder:text-[#666] outline-none transition"
        />
      </div>

      <button
        type="submit"
        disabled={status === "loading"}
        className="w-full py-4 rounded-full bg-[#D4AF37] text-[#0B0B0D] font-medium text-base hover:bg-[#E0C060] disabled:opacity-50 transition"
      >
        {status === "loading" ? "Joining…" : "Join the Waitlist →"}
      </button>

      {status === "error" && (
        <p className="text-red-400 text-sm text-center">{message}</p>
      )}
    </form>
  );
}
```

---

## 4. Share Token – Create Link

```ts
"use server";

import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { shareTokens } from "@/lib/db/schema";
import { nanoid } from "nanoid";

export async function createShareLink(manualId: string, expiresInDays = 30) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) throw new Error("Unauthorized");

  const token = nanoid(32);
  const expiresAt = expiresInDays 
    ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000) 
    : null;

  await db.insert(shareTokens).values({
    token,
    manualId,
    createdBy: user.id,
    expiresAt,
  });

  return {
    url: `${process.env.NEXT_PUBLIC_APP_URL}/share/${token}`,
    expiresAt,
  };
}
```

---

## 5. Share Token – Validate + Track View

```ts
import { db } from "@/lib/db";
import { shareTokens, manuals } from "@/lib/db/schema";
import { eq, and, or, isNull, gt, sql } from "drizzle-orm";
import { notFound } from "next/navigation";

export async function getManualByShareToken(token: string) {
  const [record] = await db
    .select({
      manual: manuals,
      tokenRecord: shareTokens,
    })
    .from(shareTokens)
    .innerJoin(manuals, eq(shareTokens.manualId, manuals.id))
    .where(
      and(
        eq(shareTokens.token, token),
        isNull(shareTokens.revokedAt),
        or(
          isNull(shareTokens.expiresAt),
          gt(shareTokens.expiresAt, new Date())
        )
      )
    )
    .limit(1);

  if (!record) {
    notFound();
  }

  return record.manual;
}

export async function trackShareView(token: string) {
  await db
    .update(shareTokens)
    .set({
      viewCount: sql`${shareTokens.viewCount} + 1`,
      lastViewedAt: new Date(),
    })
    .where(eq(shareTokens.token, token));
}
```

---

## 6. Revoke Share Link

```ts
"use server";

import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { shareTokens } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function revokeShareLink(tokenId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const result = await db
    .update(shareTokens)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(shareTokens.id, tokenId),
        eq(shareTokens.createdBy, user.id)
      )
    )
    .returning();

  if (result.length === 0) {
    throw new Error("Token not found or you don't have permission");
  }

  revalidatePath("/dashboard/share-links");
  return { success: true };
}
```

---

*Last updated: July 30, 2026*