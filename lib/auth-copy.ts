import type { Lang } from "@/lib/i18n/config";

const en = {
    login: "Login",
    signup: "Sign up",
    account: "My account",
    logout: "Log out",
    name: "Full name",
    email: "Email",
    password: "Password (min 8 characters)",
    phone: "Mobile number",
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
        exists: "This email is already registered. Please login.",
        weak: "Password must be at least 8 characters.",
        input: "Please fill all fields correctly.",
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
    password: "पासवर्ड (कम से कम 8 अक्षर)",
    phone: "मोबाइल नंबर",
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
        exists: "यह ईमेल पहले से रजिस्टर्ड है। कृपया लॉगिन करें।",
        weak: "पासवर्ड कम से कम 8 अक्षर का होना चाहिए।",
        input: "कृपया सभी जानकारी सही भरें।",
        mail: "अभी कन्फ़र्मेशन ईमेल नहीं भेजा जा सका। कृपया थोड़ी देर बाद कोशिश करें।",
        failed: "कुछ गड़बड़ हुई। कृपया दोबारा कोशिश करें।"
    }
};

export const authCopy = (lang: Lang) => (lang === "hi" ? hi : en);
