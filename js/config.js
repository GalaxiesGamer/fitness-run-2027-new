/* =====================================================================
   SITE SETTINGS
   ===================================================================== */

/* >>> PASTE YOUR GOOGLE APPS SCRIPT WEB APP URL BETWEEN THE QUOTES <<<
   It ends with /exec. While this is empty, the form does not accept registrations. */
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbylaqr99IdImdTh5Qn54iKguEl_K6bSVQWcuvotDC34gtLDDWEc8nETGopYV48oSQDZOw/exec";

const CONFIG = {
  submitEndpoint: APPS_SCRIPT_URL.trim(),
  event: {
    name: "RUN INTO 2027",
    dateText: "3 January 2027",
    dateISO: "2027-01-03T08:30:00+05:30" /* countdown target: flag off */
  },
  info: {
    venue: "Manera Stadium",
    reporting: "8:00 AM",
    flagOff: "8:30 AM"
  },
  /* Run categories by gender. "Other" / "Prefer not to say" are asked to contact the organisers. */
  categories: { Female: ["2 KM"], Male: ["5 KM", "10 KM"] },
  payment: {
    fee: "₹500",
    upiId: "8273287407@mbk"
  },
  contact: {
    phone: "+91 8273287407",
    whatsapp: "+91 9927576055"
  },
  /* Optional hero video, e.g. "video/hero-video.mp4". Leave empty to use images/hero.jpg only. */
  video: {
    hero: ""
  },
  faqs: [
    ["Who can take part?", "Everyone. The run is open to first-time runners, regular runners, families and all age groups."],
    ["Where and when is it?", "On 3 January 2027 at Manera Stadium, Uttarkashi. Reporting is at 8:00 AM and flag off is at 8:30 AM."],
    ["What are the categories and distances?", "Women run 2 KM. Men can choose 5 KM or 10 KM."],
    ["How do I register?", "Fill in the registration form, submit it, and pay the fee by UPI using your Registration ID as the payment note."],
    ["When is my registration confirmed?", "Only after the organisers manually verify your payment. Submitting the form alone does not confirm your place."],
    ["What do I receive?", "A participant T-shirt (sizes S, M, L, XL), a finisher medal and a certificate."],
    ["Are there prizes?", "Yes. In each of the 2 KM, 5 KM and 10 KM categories: 1st ₹3,100, 2nd ₹2,100, 3rd ₹1,100."],
    ["Can I bring my family?", "Yes. Families are welcome. Each participant needs to register separately."],
    ["What should I carry?", "Comfortable running shoes, warm layers for the morning, water and your Registration ID. More guidance will follow."]
  ]
};
