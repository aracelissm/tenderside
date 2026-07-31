# TenderSide – Email Setup with Resend

Complete guide for setting up transactional email for the waitlist and future product emails.

---

## 1. Why Resend

- Excellent Next.js + Vercel integration
- Native React Email support
- Strong deliverability
- Free tier: 3,000 emails/month (100/day limit)
- Pro starts at $20/month for 50,000 emails
- Perfect for both waitlist confirmations and later “Your Manual is ready” / share notifications

---

## 2. Account Setup Steps

1. Go to [https://resend.com](https://resend.com) and create an account
2. **Add & verify your domain**
   - Domains → Add Domain → `tenderside.com`
   - Add the DNS records (SPF + DKIM)
   - Wait until status = Verified
3. **Create an API Key**
   - API Keys → Create API Key
   - Copy the key (`re_...`)
4. Add to `.env.local`:
   ```env
   RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxx
   ```
5. **Monitor emails**
   - Go to the **Emails** section in the Resend dashboard
   - You can see delivery status, opens, clicks, bounces, etc.

---

## 3. Environment Variables

```env
RESEND_API_KEY=re_xxxxxxxxx
NEXT_PUBLIC_APP_URL=https://tenderside.com
```

---

## 4. Brand Colors Used in Emails

| Token          | Value     | Usage                  |
|----------------|-----------|------------------------|
| Background     | `#0B0B0D` | Email body             |
| Gold           | `#D4AF37` | Logo, accents, buttons |
| Champagne      | `#F2EAD7` | Main text              |
| Soft Gray      | `#A8A8A8` | Secondary text         |
| Muted          | `#666666` | Footer text            |

---

## 5. Official Logo Usage

Always use one of the official logo files:

- `Tenderside-Logo.png` → pure symbol (recommended for emails)
- Horizontal lockup
- Vertical lockup

Upload them to `/public/logos/` or a CDN and reference the full URL in the email HTML.

---

## 6. Cost Projection (Realistic)

| Stage                        | Monthly Emails | Recommended Plan | Cost     |
|-----------------------------|----------------|------------------|----------|
| Waitlist only               | 200 – 1,500    | Free             | $0       |
| Early MVP                   | 1,000 – 5,000  | Free or Pro $20  | $0 – $20 |
| Growing product             | 10k – 40k      | Pro $20          | $20      |
| Strong traction             | 50k – 100k     | Pro $35 / Scale  | $35–$90  |

Supabase Auth magic-link emails are **free** and do not count against your Resend quota.

---

## 7. Future Emails to Plan

- Waitlist confirmation (done)
- “Your Human Manual is ready”
- “Someone shared their Manual with you”
- Manual update notifications
- Light product updates

---

*Last updated: July 30, 2026*