// src\api\integrations.js 170326 UPDATE CREDIT
// 2026-12-21: Gemini calls go through app/api/gemini/route.js (the key is no longer in the browser).
import { supabase } from '@/lib/supabase'


// ============================================
// [FORGE LIMITS] Lifetime cap per user for ZigForge AI creations (counted in user_profiles).
//   images: ai_images_used  (max 3)      texts: ai_texts_used  (max 10)
// Needs two columns on user_profiles (see forge_limits.sql). Technical errors never block (fail-safe, like credits).
// To give one user more: update user_profiles set ai_images_used = 0, ai_texts_used = 0 where id = '...';
// ============================================
const FORGE_LIMITS = { images: 3, texts: 10 };
const FORGE_COLUMN = { images: 'ai_images_used', texts: 'ai_texts_used' };
// These accounts have no limit at all (the owner's own emails).
const FORGE_EXEMPT = ['avi668411@gmail.com', 'avi@leventhal.co.il'];
const isForgeExempt = (user) => FORGE_EXEMPT.includes(String((user && user.email) || '').toLowerCase());

// How many AI creations are left for this user. Used to show "X left" on the ZigForge screens.
// Returns { images, texts, unlimited } or null if it could not be read (the screen then shows nothing and blocks nothing).
export async function getForgeRemaining() {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    if (isForgeExempt(user)) return { images: FORGE_LIMITS.images, texts: FORGE_LIMITS.texts, unlimited: true };
    const { data: profile, error } = await supabase.from('user_profiles').select('ai_images_used, ai_texts_used').eq('id', user.id).single();
    if (error || !profile) return null;
    return {
      images: Math.max(0, FORGE_LIMITS.images - (profile.ai_images_used || 0)),
      texts: Math.max(0, FORGE_LIMITS.texts - (profile.ai_texts_used || 0)),
      unlimited: false,
    };
  } catch (e) {
    console.warn('Forge remaining read failed:', e);
    return null;
  }
}

export async function checkForgeAllowance(kind) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || isForgeExempt(user)) return;
    const col = FORGE_COLUMN[kind];
    const { data: profile, error } = await supabase.from('user_profiles').select(col).eq('id', user.id).single();
    if (error || !profile) throw error || new Error('no profile');
    if ((profile[col] || 0) >= FORGE_LIMITS[kind]) throw new Error('FORGE_LIMIT');
  } catch (e) {
    if (e.message === 'FORGE_LIMIT') throw e;
    console.warn('Forge limit check failed, continuing anyway:', e);
  }
}

export async function countForgeUse(kind) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || isForgeExempt(user)) return;
    const col = FORGE_COLUMN[kind];
    const { data: profile } = await supabase.from('user_profiles').select(col).eq('id', user.id).single();
    if (!profile) return;
    await supabase.from('user_profiles').update({ [col]: (profile[col] || 0) + 1 }).eq('id', user.id);
  } catch (e) {
    console.warn('Forge usage count failed:', e);
  }
}

// ============================================
// InvokeLLM - AI Chat (שימוש ב-Google Gemini)
// ============================================
// [CREDITS] creditType קובע כמה קרדיטים יורדו:
//   'mentor'       = 1 קרדיט  (פידבק מנטור)
//   'studio_basic' = 5 קרדיטים (Studio BASIC)
//   'studio_boost' = 10 קרדיטים (Studio BOOST)
// אם בדיקת הקרדיטים נכשלת מסיבה טכנית - ה-AI עדיין עובד (fail-safe)
//
// [MODEL SELECTION]
//   mentor       → gemini-3.5-flash (fast, cheap) [UPDATED July 2026: gemini-2.5-flash deprecated, replaced with GA successor]
//   studio_basic → gemini-3.1-pro-preview (higher quality) [UPDATED July 2026: gemini-2.5-pro deprecated; official replacement, currently preview-only]
//   studio_boost → gemini-3.1-pro-preview (higher quality)
//
// [SEARCH GROUNDING] Pass enableSearch: true to ground this specific call
// in live Google Search results instead of only the model's training
// data. Use this ONLY for calls where factual accuracy matters (e.g.
// Zig's "information"-type category reveals — checking if competitors,
// market data, etc. are real) — not for every call, to keep cost/latency
// down on calls that don't need it (thinking/middle-type guidance).
export async function InvokeLLM({ prompt, creditType = 'sys', enableSearch = false }) {
  try {

    // [FORGE LIMITS] ZigForge text calls ('forge') cost no credits but count against a lifetime cap per user.
    if (creditType === 'forge') {
      await checkForgeAllowance('texts');
      await countForgeUse('texts');
    }


    // ============================================
    // [CREDITS] בדיקת קרדיטים לפני קריאה ל-AI
    // ============================================
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('credits_used, credits_limit, credits_reset_date, plan')
          .eq('id', user.id)
          .single();


        if (profile) {
          // [CREDITS] איפוס חודשי אוטומטי אם עבר חודש מה-reset_date
          const resetDate = new Date(profile.credits_reset_date);
          const now = new Date();
          const nextReset = new Date(resetDate.getFullYear(), resetDate.getMonth() + 1, resetDate.getDate());
          // [ZigPulse] The free ZigPulse plan ('growth') is a one-time fixed
          // bank (Insight Reports) — it never resets. Every other plan keeps
          // the existing monthly reset (ZigJourney's free bank is not decided
          // yet, so it is intentionally left as it was).
          if (profile.plan !== 'growth' && now > nextReset) {
            await supabase.from('user_profiles').update({
              credits_used: 0,
              credits_reset_date: now.toISOString()
            }).eq('id', user.id);
            profile.credits_used = 0;
          }


          // [CREDITS] עלות לפי סוג פעולה
          const costs = { mentor: 1, studio_basic: 5, studio_boost: 10,prompt_generator: 20, sys: 0, forge: 0 };
          const cost = costs[creditType] ?? 1;


          // [CREDITS] חסימה אם אין מספיק קרדיטים
          if (profile.credits_used + cost > profile.credits_limit) {
            throw new Error('NO_CREDITS');
          }


          // [CREDITS] הורדת קרדיטים אחרי אישור
          await supabase.from('user_profiles').update({
            credits_used: profile.credits_used + cost
          }).eq('id', user.id);
        }
      }
    } catch (creditError) {
      // [CREDITS] אם זו שגיאת NO_CREDITS - חוסמים
      if (creditError.message === 'NO_CREDITS') throw creditError;
      // [CREDITS] כל שגיאה טכנית אחרת - ממשיכים בכל זאת (fail-safe)
      console.warn('Credits check failed, continuing anyway:', creditError);
    }
    // ============================================
    // סוף בדיקת קרדיטים
    // ============================================


    // [SERVER KEY 2026-12-21] The Gemini key is no longer in the browser. In the browser the call goes to the
    // site's own server (app/api/gemini/route.js), which holds GEMINI_API_KEY, picks the model from creditType,
    // and checks the length and the monthly limits. Code that runs on the server calls Google directly.
    let data;
    if (typeof window !== 'undefined') {
      console.log(`📡 Calling Gemini through the server${enableSearch ? ' with search grounding' : ''}...`);
      let token = '';
      try {
        const { data: s } = await supabase.auth.getSession();
        token = (s && s.session && s.session.access_token) || '';
      } catch (e) { /* guest */ }
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ prompt, creditType, enableSearch }),
      });
      console.log('✅ Server responded, status:', response.status);
      const out = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(out.error === 'AI_LIMIT' ? 'AI_LIMIT' : (out.error || `Gemini API error: ${response.statusText}`));
      data = out.data || {};
    } else {
      const model = (creditType === 'studio_basic' || creditType === 'studio_boost')
        ? 'gemini-3.1-pro-preview'
        : 'gemini-3.5-flash';
      const requestBody = { contents: [{ parts: [{ text: prompt }] }] };
      if (enableSearch) requestBody.tools = [{ google_search: {} }];
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify(requestBody),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Gemini API error: ${errorData.error?.message || response.statusText}`);
      }
      data = await response.json();
    }
    const aiText = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response from AI";

    // [SEARCH GROUNDING] When enableSearch was used, Gemini returns the
    // actual source URLs it grounded the answer in — surface these so
    // the founder can verify themselves, not just trust the AI's word.
    let sources = [];
    if (enableSearch) {
      const chunks = data.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      sources = chunks
        .map(c => c.web ? { uri: c.web.uri, title: c.web.title } : null)
        .filter(Boolean);
    }

    return {
      response: aiText,
      sources,
      usage: {},
    };
  } catch (error) {
    console.error('InvokeLLM error:', error);
    throw error;
  }
}


// ============================================
// UploadFile - העלאת קבצים ל-Supabase
// ============================================
export async function UploadFile({ file, bucket = 'uploads' }) {
  try {
    const fileExt = file.name.split('.').pop()
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
    const filePath = `${fileName}`


    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      })


    if (error) throw error


    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath)


    return {
      file_url: publicUrl,
      file_path: filePath,
      file_name: file.name,
    }
  } catch (error) {
    console.error('UploadFile error:', error)
    throw error
  }
}


// ============================================
// SendEmail - שליחת מייל דרך Resend
// ============================================
export async function SendEmail({ to, subject, html }) {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'onboarding@resend.dev',
        to,
        subject,
        html,
      }),
    })


    if (!response.ok) {
      throw new Error(`Email API error: ${response.statusText}`)
    }


    const data = await response.json()
    return data
  } catch (error) {
    console.error('SendEmail error:', error)
    throw error
  }
}


// ============================================
// CreateFileSignedUrl - גישה לקבצים פרטיים
// ============================================
export async function CreateFileSignedUrl({ filePath, bucket = 'uploads', expiresIn = 3600 }) {
  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(filePath, expiresIn)


    if (error) throw error


    return {
      signed_url: data.signedUrl,
      expires_at: new Date(Date.now() + expiresIn * 1000).toISOString(),
    }
  } catch (error) {
    console.error('CreateFileSignedUrl error:', error)
    throw error
  }
}


// פונקציות עזר נוספות
export async function GenerateImage() { return { image_url: '' }; }
export async function ExtractDataFromUploadedFile() { return { extracted_text: '' }; }
export async function UploadPrivateFile({ file, bucket = 'private' }) { return UploadFile({ file, bucket }); }


export const Core = {
  InvokeLLM,
  SendEmail,
  UploadFile,
  GenerateImage,
  ExtractDataFromUploadedFile,
  CreateFileSignedUrl,
  UploadPrivateFile,
}
