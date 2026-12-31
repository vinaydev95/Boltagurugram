import { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { WHATSAPP_CHANNEL_URL } from '@/lib/social-links';

export const metadata: Metadata = {
  alternates: { canonical: '/privacy-policy' },
  title: 'Privacy Policy | Bolta Gurugram',
  description: 'Privacy Policy for Bolta Gurugram news portal and digital services.',
};

export default function PrivacyPolicyPage() {
  return (
    <div style={{ backgroundColor: 'var(--bg-color)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />

      <main style={{ maxWidth: '850px', margin: '3rem auto', padding: '0 1.5rem', flex: 1, width: '100%', boxSizing: 'border-box' }}>
        <div style={{ backgroundColor: 'white', padding: '3rem 2.5rem', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', color: '#374151', lineHeight: '1.8' }}>
          
          {/* Header */}
          <div style={{ borderBottom: '2px solid #f3f4f6', paddingBottom: '1.5rem', marginBottom: '2.5rem' }}>
            <h1 style={{ fontSize: '2.25rem', fontWeight: '900', color: 'var(--text-dark)', margin: '0 0 0.5rem 0' }}>
              Privacy Policy
            </h1>
            <p style={{ color: 'var(--text-light)', fontSize: '0.95rem', margin: 0 }}>
              Last Updated: December 2026
            </p>
          </div>

          {/* Intro */}
          <p style={{ fontSize: '1.05rem' }}>
            <strong>Bolta Gurugram</strong>, accessible from <a href="https://boltagurugram.com/" style={{ color: 'var(--primary-color)', fontWeight: 'bold' }}>https://boltagurugram.com/</a>, respects your privacy and is committed to protecting any personal information shared with us.
          </p>

          <p style={{ fontSize: '1.05rem', backgroundColor: '#f9fafb', padding: '1.25rem', borderRadius: '8px', borderLeft: '4px solid var(--primary-color)', margin: '1.5rem 0' }}>
            यह Privacy Policy उन सभी पाठकों और उपयोगकर्ताओं पर लागू होती है जो हमारी वेबसाइट, न्यूज़लेटर, या हमारे आधिकारिक सोशल मीडिया चैनलों पर विज़िट करते हैं।
          </p>

          <p>
            यदि आपको इस नीति से संबंधित कोई सवाल हो, तो कृपया संपर्क करें:<br />
            📧 <a href="mailto:boltagurugram@gmail.com" style={{ color: 'var(--primary-color)', fontWeight: 'bold' }}>boltagurugram@gmail.com</a>
          </p>

          {/* Sections */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', marginTop: '2.5rem' }}>
            
            {/* Section 1 */}
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-dark)', marginBottom: '0.75rem' }}>
                🔹 1. आपकी सहमति (Your Consent)
              </h3>
              <p style={{ margin: 0 }}>
                हमारी वेबसाइट का उपयोग करके, आप इस Privacy Policy और इसकी शर्तों से सहमत होते हैं।
              </p>
            </div>

            {/* Section 2 */}
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-dark)', marginBottom: '0.75rem' }}>
                🔹 2. हम कौन-सी जानकारी एकत्र करते हैं (Information We Collect)
              </h3>
              <p style={{ marginBottom: '1rem' }}>हम निम्न दो प्रकार की जानकारी एकत्र करते हैं:</p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', paddingLeft: '1rem' }}>
                <div>
                  <h4 style={{ fontWeight: 'bold', margin: '0 0 0.5rem 0', color: 'var(--text-dark)' }}>A) जानकारी जो आप स्वयं प्रदान करते हैं (Information You Provide Directly):</h4>
                  <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
                    <li>नाम (Name — यदि Contact Form में दिया गया हो)</li>
                    <li>ईमेल पता (Email address — Contact Form या Newsletter सदस्यता के लिए)</li>
                    <li>फ़ोन नंबर (Phone number — यदि Contact Form में स्वेच्छा से दिया गया हो)</li>
                    <li>संदेश की सामग्री (Contact form या ईमेल के माध्यम से भेजे गए सुझाव/शिकायतें)</li>
                  </ul>
                </div>

                <div>
                  <h4 style={{ fontWeight: 'bold', margin: '0 0 0.5rem 0', color: 'var(--text-dark)' }}>B) स्वतः संग्रहित तकनीकी जानकारी (Technical &amp; Server Log Data):</h4>
                  <p style={{ margin: '0 0 0.5rem 0' }}>सुरक्षा, ट्रैफ़िक संतुलन और साइट के सुचारु संचालन के लिए हमारे सर्वर मानक HTTP लॉग फ़ाइलें सहेजते हैं। इनमें शामिल हो सकते हैं:</p>
                  <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
                    <li>IP address</li>
                    <li>Browser type (User-Agent)</li>
                    <li>Device type</li>
                    <li>Date &amp; time stamp</li>
                    <li>Referring/exit pages और अनुरोधित URL</li>
                    <li>आवश्यक Cookies (सत्र व सुरक्षा के लिए)</li>
                  </ul>
                  <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.9rem', color: 'var(--text-light)', fontStyle: 'italic' }}>
                    यह तकनीकी लॉग डेटा किसी व्यक्तिगत प्रोफ़ाइल से जोड़कर नहीं रखा जाता।
                  </p>
                </div>
              </div>
            </div>

            {/* Section 3 */}
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-dark)', marginBottom: '0.75rem' }}>
                🔹 3. वेबसाइट फ़ॉर्म व डेटा सुरक्षा सीमाएँ (Forms &amp; Data Minimization)
              </h3>
              <p style={{ marginBottom: '1rem' }}>हमारी न्यूज़ वेबसाइट केवल आवश्यक संपर्क व न्यूज़लेटर विवरण ही स्वीकार करती है:</p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', paddingLeft: '1rem' }}>
                <div>
                  <h4 style={{ fontWeight: 'bold', margin: '0 0 0.25rem 0', color: 'var(--text-dark)' }}>A) Contact Form &amp; Newsletter</h4>
                  <p style={{ margin: 0 }}>Contact पेज या फ़ुटर न्यूज़लेटर पर दी गई जानकारी केवल आपके प्रश्न का उत्तर देने या अपडेट भेजने के लिए उपयोग की जाती है।</p>
                </div>
                <div>
                  <h4 style={{ fontWeight: 'bold', margin: '0 0 0.25rem 0', color: 'var(--text-dark)' }}>B) Editorial Staff Accounts</h4>
                  <p style={{ margin: 0 }}>प्रमाणीकरण कुकीज़ केवल अधिकृत संपादकीय टीम के डैशबोर्ड लॉगिन के लिए उपयोग होती हैं; सामान्य पाठकों के लिए कोई सार्वजनिक खाता पंजीकरण आवश्यक नहीं है।</p>
                </div>
              </div>
              <p style={{ marginTop: '1rem', fontSize: '0.95rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                हम पाठकों से कोई भी संवेदनशील डेटा (जैसे contact list, photos, SMS, biometric, या सटीक GPS लोकेशन) एकत्र नहीं करते।
              </p>
            </div>

            {/* Section 4 */}
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-dark)', marginBottom: '0.75rem' }}>
                🔹 4. हम आपकी जानकारी का कैसे उपयोग करते हैं (How We Use Information)
              </h3>
              <p style={{ margin: '0 0 0.5rem 0' }}>हम प्राप्त जानकारी का उपयोग केवल इन उद्देश्यों के लिए करते हैं:</p>
              <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
                <li>हमारी न्यूज़ वेबसाइट को सुरक्षित रूप से चलाने और सुधारने के लिए</li>
                <li>पाठकों के सवालों, सुझावों, सुधार अनुरोधों और फ़ीडबैक का उत्तर देने के लिए</li>
                <li>सदस्यता लेने पर न्यूज़ अपडेट या न्यूज़लेटर भेजने के लिए</li>
                <li>वेबसाइट की सुरक्षा, स्पैम रोकथाम और सर्वर स्थिरता बनाए रखने के लिए</li>
                <li>आधिकारिक स्पॉन्सर प्लेसमेंट और (सक्रिय होने पर) Google AdSense विज्ञापन दिखाने के लिए</li>
              </ul>
            </div>

            {/* Section 5 */}
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-dark)', marginBottom: '0.75rem' }}>
                🔹 5. Cookies &amp; Advertising Technologies
              </h3>
              <p style={{ margin: '0 0 0.5rem 0' }}>हमारी वेबसाइट पर निम्न प्रकार की कुकीज़ उपयोग हो सकती हैं:</p>
              <ul style={{ margin: '0 0 1rem 0', paddingLeft: '1.5rem' }}>
                <li>Essential &amp; Functional Cookies (पेज लोडिंग व संपादकीय लॉगिन सुरक्षा के लिए)</li>
                <li>Google AdSense व अधिकृत Third-Party विज्ञापन कुकीज़ (जैसे DoubleClick / DART Cookie — विज्ञापन प्रदर्शन और रुचि-आधारित या गैर-वैयक्तिकृत विज्ञापन विकल्पों के लिए)</li>
              </ul>
              <p style={{ margin: '0 0 1rem 0' }}>आप अपने ब्राउज़र की सेटिंग्स से किसी भी समय Cookies को नियंत्रित या disable कर सकते हैं।</p>
              <p style={{ margin: 0 }}>
                Google Ads privacy policy: <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)' }}>https://policies.google.com/technologies/ads</a>
              </p>
            </div>

            {/* Section 6 */}
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-dark)', marginBottom: '0.75rem' }}>
                🔹 6. Google AdSense &amp; Third-Party Advertisers
              </h3>
              <p style={{ marginBottom: '0.5rem' }}>हमारी वेबसाइट पर विज्ञापन सेवाएँ देने के लिए Google AdSense तथा अधिकृत थर्ड-पार्टी विज्ञापन नेटवर्क कार्य कर सकते हैं।</p>
              <p style={{ margin: '0 0 0.5rem 0' }}>Google, एक थर्ड-पार्टी विक्रेता के रूप में, हमारी वेबसाइट व अन्य साइटों पर आपकी पिछली विज़िट के आधार पर प्रासंगिक विज्ञापन दिखाने के लिए cookies (जैसे DART cookie) का उपयोग कर सकता है।</p>
              <p style={{ margin: '0 0 0.5rem 0' }}>उपयोगकर्ता Google Ad Settings पर जाकर वैयक्तिकृत विज्ञापनों से बाहर निकल (opt-out) सकते हैं: <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)' }}>https://adssettings.google.com</a> या <a href="https://www.aboutads.info" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)' }}>www.aboutads.info</a>।</p>
              <p style={{ fontWeight: 'bold', margin: 0 }}>तीसरे पक्ष के विज्ञापनदाताओं की कुकीज़ पर हमारा सीधा नियंत्रण नहीं होता।</p>
            </div>

            {/* Section 7 */}
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-dark)', marginBottom: '0.75rem' }}>
                🔹 7. External Links Disclaimer
              </h3>
              <p style={{ margin: 0 }}>
                हमारी वेबसाइट में बाहरी साइट्स के लिंक हो सकते हैं (जैसे YouTube, WhatsApp, Facebook, X या आधिकारिक सरकारी पोर्टल)। इन बाहरी साइटों की सुरक्षा, सामग्री या गोपनीयता नीतियों पर हमारा कोई नियंत्रण नहीं है।
              </p>
            </div>

            {/* Section 8 */}
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-dark)', marginBottom: '0.75rem' }}>
                🔹 8. Data Retention (डेटा कितने समय तक रखा जाता है)
              </h3>
              <p style={{ margin: 0 }}>
                हम संपर्क फ़ॉर्म या न्यूज़लेटर से जुड़ा डेटा केवल उतने समय तक रखते हैं जितना कि कानूनी आवश्यकता, पाठक सहायता और संपादकीय संचालन के लिए आवश्यक हो।
              </p>
            </div>

            {/* Section 9 */}
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-dark)', marginBottom: '0.75rem' }}>
                🔹 9. Data Security (डेटा सुरक्षा)
              </h3>
              <p style={{ margin: 0 }}>
                हम HTTPS (TLS) encryption, सर्वर फ़ायरवॉल और सुरक्षित एक्सेस-कंट्रोल जैसे मानक उपाय अपनाते हैं। हालांकि इंटरनेट पर कोई भी प्रणाली 100% अभेद्य नहीं होती, हम उपयोगकर्ता डेटा की सुरक्षा के लिए निरंतर सतर्क रहते हैं।
              </p>
            </div>

            {/* Section 10 */}
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-dark)', marginBottom: '0.75rem' }}>
                🔹 10. Your Data Protection Rights (GDPR/India Rights)
              </h3>
              <p style={{ margin: '0 0 0.5rem 0' }}>हर यूज़र को निम्न अधिकार हैं:</p>
              <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
                <li>व्यक्तिगत डेटा तक पहुंच (Access)</li>
                <li>गलत डेटा को सुधारना (Rectification)</li>
                <li>डेटा हटाने का अनुरोध (Erasure)</li>
                <li>प्रोसेसिंग सीमित करने का अधिकार (Restrict Processing)</li>
                <li>डेटा पोर्टेबिलिटी (Data Portability)</li>
                <li>प्रोसेसिंग का विरोध करने का अधिकार (Object to Processing)</li>
              </ul>
              <p style={{ marginTop: '0.5rem', margin: 0 }}>हम आपके अनुरोध का 30 दिनों के भीतर जवाब देंगे।</p>
            </div>

            {/* Section 11 */}
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-dark)', marginBottom: '0.75rem' }}>
                🔹 11. CCPA (California Privacy Rights)
              </h3>
              <p style={{ margin: '0 0 0.5rem 0' }}>California consumers को निम्न अधिकार प्राप्त होते हैं:</p>
              <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
                <li>कौन-सा डेटा एकत्र किया गया है → जानने का अधिकार</li>
                <li>डेटा हटाने का अधिकार</li>
                <li>“Do Not Sell My Information” का विकल्प</li>
              </ul>
              <p style={{ marginTop: '0.5rem', margin: 0, fontStyle: 'italic' }}>
                (हम व्यक्तिगत डेटा बेचते नहीं हैं)
              </p>
            </div>

            {/* Section 12 */}
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-dark)', marginBottom: '0.75rem' }}>
                🔹 12. Children’s Privacy
              </h3>
              <p style={{ margin: 0 }}>
                हम 13 वर्ष से कम आयु के बच्चों से जानबूझकर कोई व्यक्तिगत जानकारी एकत्र नहीं करते। अगर आपको लगता है कि आपके बच्चे ने जानकारी दी है, तो हमें तुरंत संपर्क करें — हम उसे हटा देंगे।
              </p>
            </div>

            {/* Section 13 */}
            <div style={{ backgroundColor: '#f9fafb', padding: '2rem', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--text-dark)', marginBottom: '1rem' }}>
                🔹 13. Contact Information (संपर्क जानकारी)
              </h3>
              <p style={{ margin: '0 0 1.25rem 0' }}>
                यदि आपको इस Privacy Policy से संबंधित कोई प्रश्न हो, तो संपर्क करें:
              </p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '1rem' }}>
                <div>📧 <strong>Email:</strong> <a href="mailto:boltagurugram@gmail.com" style={{ color: 'var(--primary-color)' }}>boltagurugram@gmail.com</a></div>
                <div>📞 <strong>Phone:</strong> <a href="tel:+919717695232" style={{ color: 'var(--primary-color)' }}>+91 9717695232</a></div>
                <div>📍 <strong>Address:</strong> Model Town, Gurugram, Haryana 122001, India</div>
                <div>💬 <strong>WhatsApp Channel:</strong> <a href={WHATSAPP_CHANNEL_URL} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)' }}>Channel Link</a></div>
                <div>▶️ <strong>YouTube:</strong> <a href="https://youtube.com/@boltagurugram?si=3svBMOKcdBsMfoeT" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)' }}>YouTube Link</a></div>
               </div>
            </div>
          </div>

          <p style={{ textAlign: 'center', color: 'var(--text-light)', fontSize: '0.9rem', marginTop: '4rem', borderTop: '1px solid #e5e7eb', paddingTop: '1.5rem' }}>
            <strong>Bolta Gurugram</strong> – गुरुग्राम की आवाज़ | The Voice of Gurugram
          </p>

        </div>
      </main>

      <Footer />
    </div>
  );
}
