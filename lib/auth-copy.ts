import type { Lang } from "@/lib/i18n/config";

const en = {
    login: "Login",
    signup: "Sign up",
    account: "My account",
    logout: "Log out",
    name: "Full name",
    email: "Email",
    password: "Password",
    passwordHint: "At least 8 characters",
    showPassword: "Show password",
    hidePassword: "Hide password",
    phone: "Mobile number",
    phoneHint: "10 digits, for example 98765 43210",
    city: "City",
    pincode: "Pincode",
    pincodeHint: "6 digits, for example 110001",
    consentPrefix: "I agree to the",
    consentTerms: "Terms",
    consentAnd: "and",
    consentPrivacy: "Privacy Policy",
    passwordMethod: "Password",
    otpMethod: "Mobile OTP",
    sendOtp: "Send OTP",
    verifyOtp: "Verify and continue",
    otpCode: "6-digit OTP",
    otpCodeHint: "Enter the code we sent by SMS to your mobile.",
    otpSent: "OTP sent to your mobile number. Check your SMS.",
    changeNumber: "Change number",
    resendOtp: "Send OTP again",
    wait: "Please wait...",
    terms: "Terms",
    privacy: "Privacy policy",
    asideTitle: "Your pujas and bookings, all in one place",
    benefits: ["Book pandits and online pujas", "See the status of every booking", "Cancel a booking from your account"],
    loginTitle: "Login to your account",
    signupTitle: "Create an account",
    noAccount: "New here?",
    haveAccount: "Already registered?",
    loginToBook: "Please login or sign up to book a pooja.",
    myBookings: "My bookings",
    noBookings: "You have no bookings yet.",
    cancel: "Cancel booking",
    bookNow: "Book a pooja",
    confirmEmail: "Account created. Check your email and click the confirmation link, then login.",
    loading: "Loading...",
    status: { new: "Received", confirmed: "Confirmed", done: "Completed", cancelled: "Cancelled" } as Record<string, string>,
    errors: {
        invalid: "Wrong email or password.",
        unconfirmed: "Please confirm your email first. Open the link we sent you, then login.",
        email: "This email address was not accepted. Please check it or use another one.",
        busy: "Too many attempts. Please wait a minute and try again.",
        unavailable: "The login service is not reachable right now. Please try again in a minute.",
        exists: "This email is already registered. Please login.",
        weak: "Password must be at least 8 characters.",
        input: "Please fill all fields correctly.",
        consent: "Please accept the Terms and Privacy Policy to continue.",
        blocked: "This account is not active. Please contact support.",
        otpInvalid: "The OTP is wrong or has expired. Please try again.",
        mail: "We could not send the confirmation email right now. Please try again later.",
        failed: "Something went wrong. Please try again."
    } as Record<string, string>
};

const hi: typeof en = {
    login: "लॉगिन",
    signup: "साइन अप",
    account: "मेरा अकाउंट",
    logout: "लॉग आउट",
    name: "पूरा नाम",
    email: "ईमेल",
    password: "पासवर्ड",
    passwordHint: "कम से कम 8 अक्षर",
    showPassword: "पासवर्ड दिखाएं",
    hidePassword: "पासवर्ड छिपाएं",
    phone: "मोबाइल नंबर",
    phoneHint: "10 अंक, जैसे 98765 43210",
    city: "शहर",
    pincode: "पिनकोड",
    pincodeHint: "6 अंक, जैसे 110001",
    consentPrefix: "मैं सहमत हूँ",
    consentTerms: "नियम व शर्तें",
    consentAnd: "और",
    consentPrivacy: "गोपनीयता नीति",
    passwordMethod: "पासवर्ड से",
    otpMethod: "मोबाइल OTP से",
    sendOtp: "OTP भेजें",
    verifyOtp: "सत्यापित करें और आगे बढ़ें",
    otpCode: "6 अंकों का OTP",
    otpCodeHint: "SMS से भेजा गया कोड डालें।",
    otpSent: "आपके मोबाइल पर OTP भेजा गया है। कृपया SMS देखें।",
    changeNumber: "नंबर बदलें",
    resendOtp: "दोबारा OTP भेजें",
    wait: "कृपया रुकें...",
    terms: "नियम व शर्तें",
    privacy: "गोपनीयता नीति",
    asideTitle: "आपकी सभी पूजा और बुकिंग एक ही जगह",
    benefits: ["पंडित जी और ऑनलाइन पूजा बुक करें", "हर बुकिंग की स्थिति देखें", "अपने अकाउंट से बुकिंग रद्द करें"],
    loginTitle: "अपने अकाउंट में लॉगिन करें",
    signupTitle: "नया अकाउंट बनाएं",
    noAccount: "नए हैं?",
    haveAccount: "पहले से रजिस्टर्ड हैं?",
    loginToBook: "पूजा बुक करने के लिए कृपया लॉगिन या साइन अप करें।",
    myBookings: "मेरी बुकिंग",
    noBookings: "अभी कोई बुकिंग नहीं है।",
    cancel: "बुकिंग रद्द करें",
    bookNow: "पूजा बुक करें",
    confirmEmail: "अकाउंट बन गया। अपना ईमेल खोलकर कन्फ़र्मेशन लिंक पर क्लिक करें, फिर लॉगिन करें।",
    loading: "लोड हो रहा है...",
    status: { new: "प्राप्त", confirmed: "कन्फ़र्म", done: "पूर्ण", cancelled: "रद्द" },
    errors: {
        invalid: "ईमेल या पासवर्ड गलत है।",
        unconfirmed: "पहले अपना ईमेल कन्फ़र्म करें। भेजे गए लिंक को खोलें, फिर लॉगिन करें।",
        email: "यह ईमेल स्वीकार नहीं हुआ। कृपया इसे जांचें या दूसरा ईमेल डालें।",
        busy: "बहुत बार कोशिश हुई। कृपया एक मिनट बाद फिर कोशिश करें।",
        unavailable: "लॉगिन सेवा अभी उपलब्ध नहीं है। कृपया एक मिनट बाद कोशिश करें।",
        exists: "यह ईमेल पहले से रजिस्टर्ड है। कृपया लॉगिन करें।",
        weak: "पासवर्ड कम से कम 8 अक्षर का होना चाहिए।",
        input: "कृपया सभी जानकारी सही भरें।",
        consent: "आगे बढ़ने के लिए नियम व शर्तें और गोपनीयता नीति स्वीकार करें।",
        blocked: "यह अकाउंट सक्रिय नहीं है। कृपया सहायता से संपर्क करें।",
        otpInvalid: "OTP गलत है या समय सीमा समाप्त हो गई है। कृपया फिर कोशिश करें।",
        mail: "अभी कन्फ़र्मेशन ईमेल नहीं भेजा जा सका। कृपया थोड़ी देर बाद कोशिश करें।",
        failed: "कुछ गड़बड़ हुई। कृपया दोबारा कोशिश करें।"
    }
};

/** Other languages translate each Hindi string through `tr`, falling back to English. */
const translate = (source: any, fallback: any, tr: (s: string) => string): any => {
    if (typeof source === "string") {
        const value = tr(source);
        return value === source ? fallback : value;
    }
    const out: any = Array.isArray(source) ? [] : {};
    for (const key in source) out[key] = translate(source[key], fallback[key], tr);
    return out;
};

export const authCopy = (lang: Lang, tr?: (source: string) => string): typeof en => {
    if (lang === "hi") return hi;
    return lang === "en" || !tr ? en : translate(hi, en, tr);
};
