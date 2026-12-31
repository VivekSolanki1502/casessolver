import React, { createContext, useContext, useState } from 'react';

export type LanguageCode = 'en' | 'hi' | 'gu';

interface Translations {
  appName: string;
  tagline: string;
  dashboard: string;
  mobileEvidence: string;
  mobileBrief: string;
  mobileResearch: string;
  mobileCreateCase: string;
  cases: string;
  evidence: string;
  readiness: string;
  legalResearch: string;
  relatedCases: string;
  judicialBrief: string;
  notifications: string;
  auditLogs: string;
  logout: string;
  createCase: string;
  searchCases: string;
  activeRole: string;
  switchRole: string;
  aiAssistsJudgesDecide: string;
  status: string;
  filingDate: string;
}

const DICTIONARY: Record<LanguageCode, Translations> = {
  en: {
    appName: 'NyayaFlow',
    tagline: 'Smarter Case Processing. Faster Justice.',
    dashboard: 'Dashboard',
    mobileEvidence: 'Evidence',
    mobileBrief: 'Brief',
    mobileResearch: 'Research',
    mobileCreateCase: 'New case',
    cases: 'Case Repository',
    evidence: 'Evidence Locker',
    readiness: 'Case Readiness',
    legalResearch: 'Legal Research Guard',
    relatedCases: 'Case Connections',
    judicialBrief: 'Judicial Advisory Brief',
    notifications: 'Notifications & Outbox',
    auditLogs: 'Audit & Compliance',
    logout: 'Sign Out',
    createCase: 'File New Case',
    searchCases: 'Search dockets, party names, citations...',
    activeRole: 'Active Role',
    switchRole: 'Switch Role Persona',
    aiAssistsJudgesDecide: 'AI assists; judges decide. All judicial outcomes remain human-led.',
    status: 'Procedural Status',
    filingDate: 'Filing Date',
  },
  hi: {
    appName: 'न्यायप्रवाह (NyayaFlow)',
    tagline: 'अधिक सुगम केस प्रबंधन। त्वरित न्याय।',
    dashboard: 'डैशबोर्ड',
    mobileEvidence: 'साक्ष्य',
    mobileBrief: 'ब्रीफ',
    mobileResearch: 'शोध',
    mobileCreateCase: 'नया वाद',
    cases: 'केस रिपॉजिटरी',
    evidence: 'साक्ष्य लॉकर',
    readiness: 'केस तत्परता जांच',
    legalResearch: 'कानूनी स्रोत सत्यापन',
    relatedCases: 'संबंधित केस अन्वेषण',
    judicialBrief: 'न्यायिक सलाहकार ब्रीफ',
    notifications: 'सूचनाएं एवं ईमेल प्रेषण',
    auditLogs: 'ऑडिट एवं अनुपालन',
    logout: 'लॉग आउट',
    createCase: 'नया वाद दायर करें',
    searchCases: 'केस नंबर, पक्षकार या धारा खोजें...',
    activeRole: 'सक्रिय भूमिका',
    switchRole: 'भूमिका बदलें',
    aiAssistsJudgesDecide: 'एआई सहायता करता है; न्यायाधीश निर्णय लेते हैं।',
    status: 'प्रक्रियात्मक स्थिति',
    filingDate: 'दायर करने की तिथि',
  },
  gu: {
    appName: 'ન્યાયપ્રવાહ (NyayaFlow)',
    tagline: 'સરળ કેસ વ્યવસ્થાપન. ઝડપી ન્યાય.',
    dashboard: 'ડેશબોર્ડ',
    mobileEvidence: 'પુરાવા',
    mobileBrief: 'અહેવાલ',
    mobileResearch: 'સંશોધન',
    mobileCreateCase: 'નવો કેસ',
    cases: 'કેસ સંગ્રહ',
    evidence: 'પુરાવા સંગ્રહ',
    readiness: 'કેસ સજ્જતા ચકાસણી',
    legalResearch: 'કાનૂની સ્ત્રોત ચકાસણી',
    relatedCases: 'સંબંધિત કેસો',
    judicialBrief: 'ન્યાયિક સલાહકાર અહેવાલ',
    notifications: 'સૂચનાઓ અને આઉટબોક્સ',
    auditLogs: 'ઓડિટ અને પાલન',
    logout: 'લૉગ આઉટ',
    createCase: 'નવો કેસ દાખલ કરો',
    searchCases: 'કેસ નંબર, પક્ષકારો અથવા કલમો શોધો...',
    activeRole: 'સક્રિય ભૂમિકા',
    switchRole: 'ભૂમિકા બદલો',
    aiAssistsJudgesDecide: 'AI સહાય કરે છે; ન્યાયાધીશ નિર્ણય લે છે.',
    status: 'પ્રક્રિયાગત સ્થિતિ',
    filingDate: 'દાખલ કરવાની તારીખ',
  },
};

interface LanguageContextType {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<LanguageCode>('en');

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: DICTIONARY[language] }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
