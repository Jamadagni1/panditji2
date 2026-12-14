export type ZodiacKey =
    | "aries"
    | "taurus"
    | "gemini"
    | "cancer"
    | "leo"
    | "virgo"
    | "libra"
    | "scorpio"
    | "sagittarius"
    | "capricorn"
    | "aquarius"
    | "pisces";

export type ZodiacPeriod = {
    summary: string;
    career: string;
    finance: string;
    family: string;
    health: string;
    remedy: string;
};

export type ZodiacInfo = {
    symbol: string;
    name: string;
    lord: string;
    element: string;
    color: string;
    number: string;
    day: string;
    today: ZodiacPeriod;
    y2027: ZodiacPeriod;
};

export const ZODIAC_DATA: Record<ZodiacKey, ZodiacInfo> = {
    aries: {
        symbol: "♈\uFE0E",
        name: "मेष (Aries)",
        lord: "मंगल",
        element: "अग्नि तत्व",
        color: "लाल / केसरिया",
        number: "9, 1",
        day: "मंगलवार व रविवार",
        today: {
            summary: "आज का दिन आपके लिए ऊर्जा, पहल और निर्णायक कदमों से भरा रहेगा। रुके हुए कार्यों में गति आएगी और आत्मविश्वास बढ़ेगा।",
            career: "कार्यक्षेत्र में नई जिम्मेदारी मिल सकती है; जल्दबाज़ी के बजाय योजनाबद्ध ढंग से आगे बढ़ें।",
            finance: "अटके हुए धन या लंबित भुगतान से जुड़ी सकारात्मक स्थिति बन सकती है।",
            family: "परिवार में उत्साह रहेगा, पर बातचीत में संयम और धैर्य बनाए रखें।",
            health: "ऊर्जा अच्छी रहेगी; सिरदर्द या थकान से बचने के लिए पर्याप्त जल व विश्राम लें।",
            remedy: "प्रातः सूर्य को अर्घ्य दें और शिव जी या हनुमान जी का सात्विक स्मरण करें।"
        },
        y2027: {
            summary: "वर्ष 2027 मेष राशि वालों के लिए आत्म-विकास, नए दायित्वों और दीर्घकालिक योजनाओं को ठोस रूप देने का वर्ष है। अनुशासन और धैर्य से बड़े लाभ संभव हैं।",
            career: "नौकरी में पदोन्नति या नए प्रोजेक्ट्स का नेतृत्व मिल सकता है; वर्ष के मध्य में बदलाव या विस्तार के अवसर आएंगे।",
            finance: "आय के स्रोतों में सुधार के संकेत हैं; निवेश से पूर्व दस्तावेज़ और जोखिम की पूरी जांच करें।",
            family: "घर-परिवार में मांगलिक या शुभ कार्यों की चर्चा हो सकती है; बड़ों की सलाह से निर्णय आसान होंगे।",
            health: "नियमित व्यायाम और नींद का संतुलन बनाए रखें; तनाव को काम पर हावी न होने दें।",
            remedy: "नियमित प्राणायाम, सात्विक आहार और सामर्थ्यानुसार दान-पुण्य को दिनचर्या का हिस्सा बनाएं।"
        }
    },
    taurus: {
        symbol: "♉\uFE0E",