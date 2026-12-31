from typing import Dict, Any

class MultilingualService:
    LEGAL_GLOSSARY = {
        "plaint": {
            "en": "Plaint / Petition: The formal document filed by the plaintiff stating grievances and sought relief.",
            "hi": "वादपत्र (Plaint): वादी द्वारा न्यायालय में प्रस्तुत किया जाने वाला औपचारिक दस्तावेज जिसमें शिकायत और मांगी गई राहत का विवरण होता है।",
            "gu": "દાવો / અરજી (Plaint): વાદી દ્વારા ન્યાયાલયમાં રજૂ કરાયેલ દસ્તાવેજ જેમાં તેની ફરિયાદ અને માંગેલ દાદનો ઉલ્લેખ હોય છે."
        },
        "written_statement": {
            "en": "Written Statement: The defendant's formal response to each allegation made in the plaint.",
            "hi": "लिखित बयान (Written Statement): वादी के आरोपों का बिंदुवार खंडन या बचाव करने वाला प्रतिवादी का औपचारिक जवाब।",
            "gu": "લેખિત જવાબ (Written Statement): વાદીના દાવાનો મુદ્દાસર બચાવ અથવા વિરોધ કરતો પ્રતિવાદીનો જવાબ."
        },
        "interim_relief": {
            "en": "Interim Relief: Temporary protection or injunction granted by court pending final judgment.",
            "hi": "अंतरिम राहत (Interim Relief): अंतिम फैसले तक किसी पक्ष के अधिकारों की सुरक्षा हेतु दिया जाने वाला अस्थायी आदेश।",
            "gu": "વચગાળાની રાહત (Interim Relief): આખરી ચુકાદો આવે ત્યાં સુધી હકોના રક્ષણ માટે કોર્ટ દ્વારા આપવામાં આવતો હુકમ."
        },
        "evidence_graph": {
            "en": "Evidence Relationship: Cross-verifiable link connecting documentary exhibits to legal claims.",
            "hi": "साक्ष्य संबंध (Evidence Link): कानूनी दावों और प्रस्तुत किए गए दस्तावेजों के बीच सत्यापन योग्य संबंध।",
            "gu": "પુરાવા સંબંધ (Evidence Link): કાનૂની દાવાઓ અને રજૂ કરેલા દસ્તાવેજો વચ્ચેનો સંબંધી પુરાવો."
        },
        "judicial_discretion": {
            "en": "Judicial Authority: Final authority vested exclusively in the presiding Judge; AI provides non-binding assistance only.",
            "hi": "न्यायिक प्राधिकार: अंतिम निर्णय का पूर्ण अधिकार केवल पीठासीन न्यायाधीश के पास है; AI केवल गैर-बाध्यकारी सहायता प्रदान करता है।",
            "gu": "ન્યાયિક સત્તા: અંતિમ નિર્ણયનો અધિકાર માત્ર ન્યાયાધીશ પાસે છે; AI માત્ર બિન-બંધનકર્તા સહાય પૂરી પાડે છે."
        }
    }

    LEGAL_AID_RESOURCES = [
        {
            "name": "National Legal Services Authority (NALSA)",
            "url": "https://nalsa.gov.in",
            "description": "Free legal services to eligible citizens under Legal Services Authorities Act, 1987."
        },
        {
            "name": "eCourts Services Portal",
            "url": "https://ecourts.gov.in",
            "description": "National case status query and certified judgment copies portal."
        },
        {
            "name": "Supreme Court e-SCR",
            "url": "https://judgments.ecourts.gov.in",
            "description": "Digital Supreme Court Reports with verifiable neutral citations."
        }
    ]

    @classmethod
    def get_terms(cls, lang: str = "en") -> Dict[str, str]:
        lang_code = lang if lang in ["en", "hi", "gu"] else "en"
        return {k: v[lang_code] for k, v in cls.LEGAL_GLOSSARY.items()}

    @classmethod
    def get_legal_aid_info(cls) -> list[Dict[str, str]]:
        return cls.LEGAL_AID_RESOURCES
