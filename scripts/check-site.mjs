import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const errors = [];
const check = (condition, message) => { if (!condition) errors.push(message); };

check(/<html\s+lang="pt-BR"/i.test(html), "HTML language must be pt-BR.");
check(/<meta\s+name="description"/i.test(html), "SEO description is missing.");
check(/fonts\.googleapis\.com\/css2\?[^"]*display=swap/i.test(html), "Google Fonts must use display=swap to keep fallback text visible while web fonts load.");
check(/<main\s+id="main-content"/i.test(html), "Main landmark is missing.");
check(/<a\s+class="skip"\s+href="#main-content"/i.test(html), "Skip link is missing.");
check(/<canvas\s+id="rain"[^>]*aria-hidden="true"/i.test(html), "Decorative canvas must be hidden from assistive technology.");
check(/prefers-reduced-motion\s*:\s*reduce/i.test(html), "Reduced-motion CSS is missing.");
check(/matchMedia\('\(prefers-reduced-motion: reduce\)'\)/.test(html), "Reduced-motion JS handling is missing.");
check(/visibilitychange/.test(html) && /document\.hidden/.test(html), "Decorative animation must pause when the page is hidden.");
check(/menu\.focus\(\)/.test(html), "Escape should return keyboard focus to the mobile menu trigger.");
check(/<nav\s+id="nav-menu"[^>]*aria-label="Navegação principal"/i.test(html), "Main navigation needs an accessible name.");
check(/aria-expanded="false"/.test(html) && /aria-controls="nav-menu"/.test(html), "Mobile menu state/control semantics are missing.");
check(/aria-label="Abrir menu"/.test(html) && /Fechar menu/.test(html), "Mobile menu accessible label must reflect its state.");
check(/e.key===\x27Escape\x27/.test(html), "Mobile menu must support Escape to close.");
check(/id="form-result"[^>]*role="status"[^>]*aria-live="polite"/.test(html), "Contact feedback must be announced to assistive technology.");
check(/id="copy-again"[^>]*hidden/.test(html), "Copy-again button is missing.");
check(/navigator\.clipboard/.test(html) && /execCommand\('copy'\)/.test(html), "Clipboard fallback is missing.");
check(/maxlength="1200"/i.test(html), "Contact message length limit is missing.");

check(/id="form-no-js" class="contact-no-js"/.test(html), "A clear no-JavaScript contact fallback must be present.");
check(/<button class="btn submit" type="submit" disabled>/.test(html), "Contact submission must stay disabled until the safe client-side handler is ready.");
check(/contactForm\.addEventListener\('submit',async e=>/.test(html), "Contact submission handler must be attached to the existing form.");
check(/submitButton\.disabled=false/.test(html), "Contact submission may only be enabled after its handler is registered.");
check(/form-no-js.*setAttribute\('hidden'/.test(html), "The no-JavaScript fallback notice must be hidden only after enhancement.");

check(/name="telefone"[^>]*minlength="10"[^>]*maxlength="20"[^>]*pattern="\[0-9\(\)\+ -\]\{10,20\}"/i.test(html), "Contact phone field must constrain length and accepted characters.");
check(/assets\/js\/phone-validation\.js/.test(html), "Contact phone digit validation script is missing.");
check(/name="telefone"[^>]*aria-describedby="telefone-ajuda"/i.test(html), "Contact phone field must reference its visible format guidance.");
check(/<small id="telefone-ajuda">[^<]*DDD[^<]*10 a 13 números/i.test(html), "Contact phone guidance must explain DDD and accepted digit count.");

const phoneValidation = await readFile(new URL("../assets/js/phone-validation.js", import.meta.url), "utf8");
check(/digits\.length >= 10 && digits\.length <= 13/.test(phoneValidation), "Contact phone must contain 10 to 13 digits.");
check(/setCustomValidity/.test(phoneValidation), "Phone validation must use native accessible validity feedback.");
check(/setAttribute\(["\']aria-invalid["\']/.test(phoneValidation), "Phone format errors must be exposed through aria-invalid.");

// Exercise the browser validation handler with a minimal DOM mock so digit-count
// behavior is tested, not merely inferred from source-code patterns.
const phoneCases = [
  ["(49) 99999-9999", ""],
  ["49999999999", ""],
  ["+55 (49) 99999-9999", ""],
  ["123456789", "Informe um telefone com DDD e de 10 a 13 números."],
  ["12345678901234", "Informe um telefone com DDD e de 10 a 13 números."],
  ["++++++++++", "Informe um telefone com DDD e de 10 a 13 números."],
  ["", ""],
];
let phoneInputHandler;
let phoneBlurHandler;
const mockPhone = {
  value: "",
  customValidity: "",
  ariaInvalid: "false",
  setAttribute(name, value) { if (name === "aria-invalid") this.ariaInvalid = value; },
  addEventListener(event, handler) {
    if (event === "input") phoneInputHandler = handler;
    if (event === "blur") phoneBlurHandler = handler;
  },
  setCustomValidity(message) { this.customValidity = message; },
};
runInNewContext(phoneValidation, {
  document: { querySelector: () => mockPhone },
});
check(typeof phoneInputHandler === "function" && typeof phoneBlurHandler === "function", "Phone validation must register input and blur handlers.");
for (const [value, expectedMessage] of phoneCases) {
  mockPhone.value = value;
  phoneInputHandler?.();
  check(mockPhone.customValidity === expectedMessage, `Unexpected phone validation result for "${value}".`);
  check(mockPhone.ariaInvalid === String(value.trim() !== "" && expectedMessage !== ""), `Unexpected aria-invalid state for "${value}".`);
}

check(/não envia nem armazena dados/i.test(html), "Contact form privacy disclosure is missing.");
check(/CONCEITOS ILUSTRATIVOS[^<]*/i.test(html), "Portfolio concept disclosure is missing.");
check((html.match(/class="project-card"/g) ?? []).length === 3, "Expected three concept cards.");
check(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i.test(html), "Structured SEO data is missing.");

check(/if\(canvas&&ctx\)\{/.test(html), "Decorative canvas must be optional and must not abort the page script.");
check(/IntersectionObserver/.test(html) && /reveal-visible/.test(html), "Scroll-reveal behavior is missing.");

check(/"@type":"City","name":"Macieira"/.test(html), "Local service area should identify Macieira, SC.");
check(/MACIEIRA\s*•\s*SC/i.test(html), "Visible local service area is missing.");
check(/id="como-funciona"/.test(html) && /steps-grid/.test(html), "Three-step customer journey section is missing.");
check(/não envia nem armazena dados/i.test(html), "Contact flow must disclose that it does not send or store submissions.");
check(/não foi enviada à Lumenzzatto/i.test(html), "Contact confirmation must state that the request was not sent.");
check(!/(?:SISTEMA ONLINE|OPERAÇÃO\s*•\s*ATIVA)/i.test(html), "Decorative status labels must not imply live operational telemetry.");

check(/\.reveal-item\.reveal-pending/.test(html), "Scroll-reveal styling is missing.");
check(/\.track\{animation:none!important/.test(html), "Ticker must remain static for reduced-motion users.");

check(/class="rail l" aria-hidden="true"/.test(html) && /class="rail r" aria-hidden="true"/.test(html), "Decorative edge rails must be hidden from assistive technology.");
check(/class="noise" aria-hidden="true"/.test(html) && /class="scan" aria-hidden="true"/.test(html), "Decorative noise and scan layers must be hidden from assistive technology.");
check(/<form id="form">/.test(html) && /name="nome"[^>]*required/.test(html) && /name="telefone"[^>]*required/.test(html), "Required contact fields must remain available.");

check(html.includes("body:not(.menu-enhanced) .nav nav{display:flex;position:static"), "Mobile navigation must remain vertically readable when JavaScript is unavailable.");
check(html.includes("body.menu-enhanced .nav nav{display:none"), "Mobile navigation must only collapse after JavaScript enhancement is enabled.");
check(html.includes("body.menu-enhanced .nav nav.open{display:flex"), "Enhanced mobile navigation must expose its open state.");
check(/if\(menu&&nav\)\{\s*document\.body\.classList\.add\(['"]menu-enhanced['"]\)/.test(html), "Mobile navigation enhancement must be enabled only when both menu controls exist.");
check(/if\(menu&&nav\)\{[\s\S]*?menu\.addEventListener\(/.test(html), "Mobile menu event handlers must be guarded when controls are unavailable.");


check(/\.herofoot\{[^}]*color:#879391/.test(html), "Hero footer service and decorative disclosure text must meet the improved contrast color.");
check(/\.coords\{[^}]*color:#879391/.test(html), "Project concept disclaimer must use the readable muted text color.");
check(/footer\{[^}]*color:#879391/.test(html), "Footer text must use the readable muted text color.");
check(/class="codetag" aria-hidden="true"/.test(html), "Decorative binary code stream must be hidden from assistive technology.");
check(/<div class="visual" aria-hidden="true">/.test(html), "Decorative hero illustration must be hidden from assistive technology.");
check(/<div class="ticker" aria-hidden="true">/.test(html), "Repeated decorative ticker must be hidden from assistive technology.");

const markup = html.replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
const ids = new Map();
for (const tag of markup.matchAll(/<([a-z][\w:-]*)\b([^>]*)>/gi)) {
  const attr = tag[2].match(/\bid\s*=\s*["']([^"']+)["']/i);
  if (attr) {
    const id = attr[1];
    if (ids.has(id)) errors.push("Duplicate id: " + id);
    ids.set(id, true);
  }
}
for (const anchor of markup.matchAll(/<a\b[^>]*href=["']#([^"']+)["'][^>]*>/gi)) {
  if (!ids.has(anchor[1])) errors.push("Broken in-page link: #" + anchor[1]);
}

const jsonld = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
if (jsonld) {
  try { JSON.parse(jsonld[1]); }
  catch { errors.push("Structured JSON-LD must parse as JSON."); }
}

const robots = await readFile(new URL("../robots.txt", import.meta.url), "utf8");
check(robots.includes("User-agent: *") && robots.includes("Allow: /"), "robots.txt must allow public search crawlers to access the site.");

if (errors.length) {
  console.error("Site quality check failed:\n- " + errors.join("\n- "));
  process.exitCode = 1;
} else {
  console.log("Site quality checks passed, including phone-validation behavior.");
}
