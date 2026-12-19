import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PerksStrip } from '../../shared/components/perks-strip/perks-strip';

interface InfoSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

interface InfoPage {
  eyebrow: string;
  title: string;
  intro: string;
  sections: InfoSection[];
}

/**
 * Help / policy pages (FAQ, shipping & returns, privacy, terms).
 * One component, four routes — the route data picks the content,
 * so the layout and typography stay identical across all of them.
 */
@Component({
  selector: 'app-info',
  imports: [RouterLink, PerksStrip],
  templateUrl: './info.html',
  styleUrl: './info.scss',
})
export class Info {
  private route = inject(ActivatedRoute);
  pageKey = (this.route.snapshot.data['page'] as string) ?? 'faq';
  page = PAGES[this.pageKey] ?? PAGES['faq'];
}

const PAGES: Record<string, InfoPage> = {
  faq: {
    eyebrow: 'Help centre',
    title: 'Frequently Asked Questions',
    intro: 'Quick answers about orders, delivery, exchanges and payments. Still stuck? Our contact page is one tap away.',
    sections: [
      {
        heading: 'How do I place an order?',
        paragraphs: ['Pick a product, choose your size and add it to your bag. At checkout you will be asked to sign in (or create a free account), confirm your delivery address, and place the order. Payment is Cash on Delivery, so there is nothing to pay online.'],
      },
      {
        heading: 'How much is shipping, and how long does delivery take?',
        paragraphs: ['Shipping is free on orders of ₹999 and above. Smaller orders carry a ₹79 delivery charge, shown clearly in your bag before you check out. Most orders arrive within 3–5 working days; remote PIN codes can take a little longer.'],
      },
      {
        heading: 'Can I exchange or return an item?',
        paragraphs: ['Yes — we offer an easy 7-day exchange on unused items in their original packaging, with tags attached. If the product itself is damaged or wrong, tell us within 7 days and we will replace it or refund you. See the Shipping & Returns page for the full policy.'],
      },
      {
        heading: 'How do I track my order?',
        paragraphs: ['Sign in and open Your Orders. Every order shows a live status — placed, confirmed, shipped, delivered — and you can cancel from the same page while the order is still being prepared.'],
      },
      {
        heading: 'Are the Kashmiri craft products genuine?',
        paragraphs: ['Yes. Our shawls, jewellery and ethnic pieces are made by hand in Kashmir and certified authentic before they are listed. Where a product carries a certificate, a copy travels with your order.'],
      },
      {
        heading: 'I forgot my password. What now?',
        paragraphs: ['Use the "Forgot your password?" link on the sign-in page. We will email you a reset link — for your security we never show or send your existing password.'],
      },
      {
        heading: 'Do you offer member pricing?',
        paragraphs: ['Yes. Members on our email list hear about Friday new arrivals first and get member-only prices on handcrafted pieces. Join from the footer of any page — one email a week, no spam.'],
      },
    ],
  },
  'shipping-returns': {
    eyebrow: 'Delivery & exchanges',
    title: 'Shipping & Returns',
    intro: 'Everything about how your order reaches you, and what happens if it is not right.',
    sections: [
      {
        heading: 'Shipping charges',
        paragraphs: ['We keep shipping simple and show the exact charge in your bag before checkout — no surprises at the door.'],
        bullets: [
          'Free shipping on orders of ₹999 and above',
          '₹79 delivery charge on orders below ₹999',
          'Cash on Delivery available across India at no extra charge',
        ],
      },
      {
        heading: 'Delivery time',
        paragraphs: [
          'Orders are usually confirmed within one working day and delivered in 3–5 working days after that. Handcrafted pieces are checked by hand before dispatch, which can add a day during festive rush.',
          'The delivery estimate on each product page is exactly that — an estimate. Weather, festivals and remote PIN codes can move it by a day or two.',
        ],
      },
      {
        heading: '7-day exchange',
        paragraphs: ['Changed your mind about the size or colour? We offer an easy 7-day exchange from the date of delivery.'],
        bullets: [
          'Item must be unused, unwashed and in original packaging with tags',
          'Innerwear and personalised items cannot be exchanged for hygiene reasons',
          'Start an exchange from the contact page with your order number',
        ],
      },
      {
        heading: 'Damaged or wrong items',
        paragraphs: ['If your order arrives damaged, defective or different from what you ordered, contact us within 7 days with a photo. We will send a replacement or refund you in full — including any shipping you paid.'],
      },
      {
        heading: 'Refunds',
        paragraphs: ['Approved refunds are processed within 5–7 working days. Cash on Delivery refunds are sent to your bank account or UPI ID, which we will ask for over email.'],
      },
      {
        heading: 'Cancelling an order',
        paragraphs: ['You can cancel from the order tracking page while the order is still "placed" or "confirmed". Once it is shipped, please use the exchange process instead.'],
      },
    ],
  },
  privacy: {
    eyebrow: 'Your data',
    title: 'Privacy Policy',
    intro: 'What we collect, why we collect it, and the choices you have. Written in plain language, because privacy policies should be readable.',
    sections: [
      {
        heading: 'What we collect',
        paragraphs: ['Only what we need to run the store:'],
        bullets: [
          'Account details — your name, email and password (stored hashed, never readable by us)',
          'Delivery details — addresses and phone number you save for orders',
          'Order history — what you bought, so we can track, exchange and support it',
          'Wishlist and bag contents, so they are waiting when you come back',
        ],
      },
      {
        heading: 'What we never collect',
        paragraphs: ['We do not store card details — orders are Cash on Delivery, and any future online payment will be handled by a certified payment provider, not by us. We never sell your personal data to anyone.'],
      },
      {
        heading: 'How we use your data',
        paragraphs: ['To deliver your orders, send order and delivery updates, answer your messages, and — only if you join the member list — send one email a week about new arrivals and member pricing. Every marketing email has an unsubscribe link.'],
      },
      {
        heading: 'Cookies and local storage',
        paragraphs: ['We use your browser storage to keep you signed in and to remember your bag and wishlist on this device. There are no advertising trackers on this store.'],
      },
      {
        heading: 'Your choices',
        paragraphs: ['You can edit or delete saved addresses anytime from your account page. To delete your account and personal data entirely, write to us from the contact page and we will confirm once it is done, keeping only records the law requires us to retain (such as tax invoices).'],
      },
      {
        heading: 'Changes to this policy',
        paragraphs: ['If this policy changes in a way that affects you, we will update this page and note the change here before it takes effect.'],
      },
    ],
  },
  terms: {
    eyebrow: 'The fine print, kept short',
    title: 'Terms of Use',
    intro: 'The agreement between you and Kashmir Loom when you browse or buy from this store.',
    sections: [
      {
        heading: 'Using the store',
        paragraphs: ['By using this website you agree to these terms. You must be 18 or older, or shopping with a parent or guardian, to place an order. Keep your account password to yourself — orders placed from your account are treated as yours.'],
      },
      {
        heading: 'Products and prices',
        paragraphs: [
          'We describe every product as honestly as we can. Handcrafted pieces may vary slightly in weave, shade or finish — that is the nature of handmade work, not a defect.',
          'Prices are in Indian rupees and include taxes. If a price is ever listed wrongly by mistake, we will contact you before dispatch and you may cancel for a full refund.',
        ],
      },
      {
        heading: 'Orders and payment',
        paragraphs: ['An order is confirmed once it shows as "confirmed" in your account. Payment is Cash on Delivery unless we clearly offer another method at checkout. We may cancel an order if the item is out of stock, the address is undeliverable, or the order looks fraudulent — and we will tell you why.'],
      },
      {
        heading: 'Coupons and member pricing',
        paragraphs: ['Coupons have their own conditions (minimum order, expiry, one per order) shown where they are issued. Coupons cannot be exchanged for cash and may be withdrawn if misused.'],
      },
      {
        heading: 'Exchanges and refunds',
        paragraphs: ['Our 7-day exchange and damaged-item policy is described on the Shipping & Returns page and forms part of these terms.'],
      },
      {
        heading: 'Content and brand',
        paragraphs: ['The Kashmir Loom name, logo, product photography and copy on this site belong to Kashmir Loom and may not be reused commercially without permission.'],
      },
      {
        heading: 'Liability',
        paragraphs: ['Nothing in these terms limits your rights under Indian consumer law. To the extent the law allows, our liability for an order is limited to the amount you paid for it.'],
      },
      {
        heading: 'Governing law',
        paragraphs: ['These terms are governed by the laws of India, and disputes are subject to the courts of competent jurisdiction in India.'],
      },
    ],
  },
};
