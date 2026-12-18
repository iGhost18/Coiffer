import { useEffect } from "react";
import { Link } from "react-router-dom";
import "./legal.css";

const SUPPORT_EMAIL = "[support@yourdomain.com]";
const SUPPORT_WHATSAPP = "[+234XXXXXXXXXX]";
const UPDATED = "20 October 2026";

const DOCS = {
  terms: {
    title: "Terms of Service",
    sections: [
      ["About Coiffer", ["Coiffer is a platform that connects customers with independent barbers, stylists and other service providers (“Experts”). Experts are not employees or agents of Coiffer. The service is provided by the Expert, not by Coiffer."]],
      ["Accounts", ["You must be at least 18 and give accurate information. You are responsible for your account and password. Experts join by invitation and we may suspend or remove an account that breaks these terms."]],
      ["Bookings and payments", ["Payments are processed online by Flutterwave. The price at checkout is the Expert’s service total plus a flat service fee of ₦195 [per booking]. Coiffer holds the payment until the service is confirmed, then pays the Expert. See the Refund Policy for cancellations and refunds."]],
      ["Disputes", ["If a service goes wrong, raise a dispute in the app before the payment is released. We review disputes in good faith and decide whether to release the payment to the Expert or refund the customer."]],
      ["Acceptable use", ["Do not harass others, post unlawful or misleading content, impersonate anyone, or try to avoid platform fees or break the platform’s security."]],
      ["Your content", ["You keep ownership of the photos, posts and messages you upload. You give Coiffer a licence to display them on the platform so the service can work."]],
      ["Liability", ["To the extent the law allows, Coiffer is not responsible for the quality of services, injuries, or losses arising from services provided by Experts. Nothing here limits rights you have under Nigerian law."]],
      ["Changes and governing law", ["We may update these terms and will post the new date here. These terms are governed by the laws of the Federal Republic of Nigeria."]],
      ["Contact", [`Email ${SUPPORT_EMAIL} or WhatsApp ${SUPPORT_WHATSAPP}.`]],
    ],
  },
  privacy: {
    title: "Privacy Policy",
    sections: [
      ["Who we are", ["[Your business name] (“Coiffer”) runs this platform and is responsible for your personal data. Contact: " + SUPPORT_EMAIL + "."]],
      ["What we collect", [
        "Account details: name, username, email, phone number and password.",
        "Profile and activity: photos, posts, stories, messages, ratings and bookings.",
        "Location: your device location, only if you allow it, to show Experts near you. Experts’ locations are shown on the map.",
        "Booking details: appointment, address and contact details, which are shared with the Expert you book.",
        "Payments: card and bank payments are processed by Flutterwave and we do not store card details. Experts give bank details so we can pay them.",
        "Technical data: device and browser information, IP address and push notification tokens.",
      ]],
      ["How we use it", ["To run accounts and bookings, process payments and payouts, show nearby Experts, send notifications and emails, prevent fraud, handle disputes, and meet legal duties."]],
      ["Who we share it with", ["Service providers that help us run the platform: Flutterwave (payments), Cloudinary (images and video), MongoDB Atlas (database), Railway and Vercel (hosting), Resend (email) and Sentry (error monitoring). Customers and Experts see what is needed to complete a booking. We do not sell your data."]],
      ["How long we keep it", ["While your account is active. Payment and booking records are kept for [X years] to meet legal and accounting duties."]],
      ["Your rights", ["Under the Nigeria Data Protection Act 2023 you can ask to access, correct or delete your data, or object to certain uses, by contacting " + SUPPORT_EMAIL + ". You can also complain to the Nigeria Data Protection Commission."]],
      ["Security and children", ["We use reasonable technical measures to protect your data, but no system is perfectly secure. Coiffer is not for people under 18."]],
      ["Changes", ["We will post changes on this page and update the date."]],
    ],
  },
  refund: {
    title: "Refund & Cancellation Policy",
    sections: [
      ["How payment works", ["Your payment is held when you book. After your appointment, you confirm the service. If you do not respond within [X hours], the payment is released to the Expert automatically. If something went wrong, raise a dispute before then."]],
      ["Cancelling a booking", ["Cancel at least [X hours] before the appointment for a [full] refund. Later cancellations may be [partly refunded / non-refundable]."]],
      ["If the Expert cancels or does not show up", ["You receive a full refund, including the service fee."]],
      ["Disputes", ["We review the details and decide to either release the payment to the Expert or refund you. We may contact both sides for more information."]],
      ["Service fee", ["The ₦195 service fee is [refunded only when the booking is cancelled by the Expert or by us / non-refundable]."]],
      ["Refund timing", ["Approved refunds are sent back to your original payment method through Flutterwave. Banks usually take [X–Y business days]."]],
      ["Store orders", ["For products bought in the store: [return window and conditions, for example damaged or wrong items reported within X days]."]],
      ["Contact", [`Email ${SUPPORT_EMAIL} or WhatsApp ${SUPPORT_WHATSAPP}.`]],
    ],
  },
};

// Small row of links. Drop it into the Footer, login and register pages so
// people can actually find these pages:  <LegalLinks />
export function LegalLinks({ className = "" }) {
  return (
    <nav className={`legal-inline-links ${className}`} aria-label="Legal">
      <Link to="/terms">Terms</Link>
      <span aria-hidden="true">·</span>
      <Link to="/privacy">Privacy</Link>
      <span aria-hidden="true">·</span>
      <Link to="/refund-policy">Refunds</Link>
    </nav>
  );
}

function LegalPage({ doc }) {
  const { title, sections } = DOCS[doc];

  // The links at the bottom switch between legal pages, so start each one at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [doc]);

  return (
    <div className="legal-wrap">
      <div className="legal">
        <Link to="/" className="legal-back">← Back</Link>
        <h1>{title}</h1>
        <p className="legal-date">Last updated: {UPDATED}</p>
        {sections.map(([heading, paras]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            {paras.map((p, i) => <p key={i}>{p}</p>)}
          </section>
        ))}
        <p className="legal-links">
          <Link to="/terms">Terms</Link> · <Link to="/privacy">Privacy</Link> · <Link to="/refund-policy">Refunds</Link>
        </p>
      </div>
    </div>
  );
}

export const Terms = () => <LegalPage doc="terms" />;
export const Privacy = () => <LegalPage doc="privacy" />;
export const RefundPolicy = () => <LegalPage doc="refund" />;